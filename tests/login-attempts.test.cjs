/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function loadModule(path, imports = {}) {
  const source = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const exports = {};
  vm.runInNewContext(source, {
    exports, Date, console, process: { env: { ...process.env, JWT_SECRET: 'test-secret' } },
    require(name) {
      if (name in imports) return imports[name];
      throw new Error(`Unexpected import: ${name}`);
    },
  });
  return exports;
}

function mockDb() {
  const records = new Map();
  function evaluate(value, doc) {
    if (typeof value === 'string' && value.startsWith('$')) return doc[value.slice(1)];
    if (!value || typeof value !== 'object' || value instanceof Date) return value;
    if (Array.isArray(value)) return value.map(item => evaluate(item, doc));
    if ('$ifNull' in value) {
      const [first, fallback] = evaluate(value.$ifNull, doc);
      return first == null ? fallback : first;
    }
    if ('$lte' in value) {
      const [a, b] = evaluate(value.$lte, doc);
      return a <= b;
    }
    if ('$eq' in value) {
      const [a, b] = evaluate(value.$eq, doc);
      return a === b;
    }
    if ('$add' in value) return evaluate(value.$add, doc).reduce((a, b) => a + b);
    if ('$cond' in value) {
      const [condition, yes, no] = value.$cond;
      return evaluate(condition, doc) ? evaluate(yes, doc) : evaluate(no, doc);
    }
    throw new Error('Unsupported expression');
  }
  const collection = {
    async createIndex() {},
    async findOneAndUpdate(query, pipeline) {
      let doc = { ...(records.get(query._id) || { _id: query._id }) };
      for (const stage of pipeline) {
        const fields = Object.fromEntries(
          Object.entries(stage.$set).map(([key, value]) => [key, evaluate(value, doc)])
        );
        doc = { ...doc, ...fields };
      }
      records.set(query._id, doc);
      return { ...doc };
    },
    async deleteOne(query) {
      const doc = records.get(query._id);
      if (doc && doc.attempts === query.attempts &&
          doc.expiresAt.getTime() === query.expiresAt.getTime()) records.delete(query._id);
    },
  };
  return { collection: () => collection };
}

test('limits each account and realm after five attempts and resets after 15 minutes', async () => {
  const { reserveLoginAttempt } = loadModule('lib/loginAttempts.js');
  const db = mockDb();
  const start = new Date('2026-01-01T00:00:00Z');
  for (let i = 0; i < 5; i++) {
    assert.equal((await reserveLoginAttempt(db, 'admin', 'Test@example.com', start)).allowed, true);
  }
  const blocked = await reserveLoginAttempt(db, 'admin', 'test@example.com', start);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfter, 900);
  assert.equal((await reserveLoginAttempt(db, 'user', 'test@example.com', start)).allowed, true);
  assert.equal((await reserveLoginAttempt(db, 'admin', 'test@example.com',
    new Date(start.getTime() + 900000))).allowed, true);
});

test('successful login clears attempts without removing a later concurrent attempt', async () => {
  const { reserveLoginAttempt } = loadModule('lib/loginAttempts.js');
  const db = mockDb();
  const now = new Date('2026-01-01T00:00:00Z');
  const first = await reserveLoginAttempt(db, 'admin', 'a', now);
  await first.clear();
  const second = await reserveLoginAttempt(db, 'admin', 'a', now);
  const later = await reserveLoginAttempt(db, 'admin', 'a', now);
  await second.clear();
  for (let i = 0; i < 3; i++) await reserveLoginAttempt(db, 'admin', 'a', now);
  assert.equal((await reserveLoginAttempt(db, 'admin', 'a', now)).allowed, false);
  await later.clear();
});

test('admin redirect uses a relative URL even behind a local reverse proxy', async () => {
  class NextResponse {
    constructor(body, options) {
      this.status = options.status;
      this.headers = new Headers(options.headers);
      this.cookies = { delete() {} };
    }
    static next() { return { next: true }; }
  }
  const { middleware } = loadModule('middleware.js', {
    'next/server': { NextResponse },
    jose: { jwtVerify: async () => { throw new Error('invalid'); } },
  });
  const request = {
    url: 'http://localhost:3001/admin',
    nextUrl: { pathname: '/admin', searchParams: new URLSearchParams() },
    cookies: { get: () => undefined },
    headers: new Headers(),
  };
  const response = await middleware(request);
  assert.equal(response.status, 307);
  assert.equal(response.headers.get('location'), '/login');
});

test('both login endpoints enforce the limit and clear it after a successful login', async () => {
  const { reserveLoginAttempt } = loadModule('lib/loginAttempts.js');
  for (const [path, identifier, input] of [
    ['app/api/auth/login/route.js', 'email', 'admin@example.com'],
    ['app/api/userapi/auth/login/route.js', 'username', 'member'],
  ]) {
    const limiterDb = mockDb();
    const account = { _id: { toString: () => '1' }, email: input, username: input,
      password: 'stored', role: 'admin', isActive: true };
    const db = {
      collection: name => name === 'login_attempt_limits' ? limiterDb.collection() :
        { findOne: async () => account },
    };
    const NextResponse = {
      json(body, options) {
        return { body, status: options.status, headers: new Headers(options.headers),
          cookies: { set() {} } };
      },
    };
    const { POST } = loadModule(path, {
      'next/server': { NextResponse },
      '@/lib/mongodb': { connectDB: async () => db },
      '@/lib/loginAttempts': { reserveLoginAttempt },
      bcryptjs: { compare: async password => password === 'correct' },
      jsonwebtoken: { default: { sign: () => 'token' } },
    });
    const login = password => POST({ json: async () => ({ [identifier]: input, password }) });
    for (let i = 0; i < 4; i++) assert.equal((await login('wrong')).status, 401);
    assert.equal((await login('correct')).status, 200);
    for (let i = 0; i < 5; i++) assert.equal((await login('wrong')).status, 401);
    const blocked = await login('correct');
    assert.equal(blocked.status, 429);
    assert.ok(Number(blocked.headers.get('retry-after')) > 0);
  }
});
