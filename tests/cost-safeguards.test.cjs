const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

async function load(file, globals = {}, imports = {}) {
  const context = vm.createContext({ console: { log() {}, error() {}, warn() {} }, URL, TextEncoder, ...globals });
  const module = new vm.SourceTextModule(fs.readFileSync(file, 'utf8'), { context });
  await module.link(async name => {
    const exports = imports[name];
    assert.ok(exports, `Unexpected import: ${name}`);
    const stub = new vm.SyntheticModule(Object.keys(exports), function () {
      for (const [key, value] of Object.entries(exports)) this.setExport(key, value);
    }, { context });
    return stub;
  });
  await module.evaluate();
  return module.namespace;
}

const response = {
  next: () => ({ kind: 'next' }),
  redirect: url => ({ kind: 'redirect', url: String(url), cookies: { delete() {} } }),
};
const request = (path, agent = 'Mozilla/5.0', token) => ({
  nextUrl: new URL(`https://example.com${path}`), url: `https://example.com${path}`,
  headers: new Headers({ 'user-agent': agent }), cookies: { get: () => token ? { value: token } : undefined },
});
async function middleware(verify = async () => ({ payload: { role: 'admin' } })) {
  return load('middleware.js', { process: { env: { JWT_SECRET: 'test-only' } } }, {
    'next/server': { NextResponse: response }, 'jose': { jwtVerify: verify },
  });
}
for (const path of ['/articles?search=phone', '/news?category=tech', '/gadgets?search=watch']) {
  test(`public filters remain public: ${path}`, async () => {
    const mod = await middleware(() => { throw new Error('Public request must not verify JWT'); });
    assert.equal((await mod.middleware(request(path))).kind, 'next');
  });
}
test('observed crawler is redirected to unfiltered public listing', async () => {
  const mod = await middleware();
  const result = await mod.middleware(request('/articles?search=phone', 'AhrefsBot'));
  assert.equal(result.url, 'https://example.com/articles');
});
test('admin still requires authentication', async () => {
  const mod = await middleware();
  assert.equal((await mod.middleware(request('/admin/users'))).url, 'https://example.com/login');
});
test('valid admin token passes and invalid token redirects', async () => {
  const valid = await middleware();
  assert.equal((await valid.middleware(request('/admin/users', '', 'test-token'))).kind, 'next');
  const invalid = await middleware(async () => { throw new Error('expired'); });
  assert.equal((await invalid.middleware(request('/admin/users', '', 'test-token'))).url, 'https://example.com/login');
});
test('superuser restriction remains enforced', async () => {
  const mod = await middleware(async () => ({ payload: { role: 'superuser' } }));
  assert.equal((await mod.middleware(request('/admin/create-admin', '', 'test-token'))).url, 'https://example.com/admin/unauthorized');
});

function storage(initial) {
  const values = new Map(initial ? [['visitorCountry', initial]] : []);
  return { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
}
test('country lookup shares an in-flight request and persists the actual countryCode', async () => {
  let calls = 0;
  const store = storage();
  const mod = await load('lib/visitorCountry.js', {
    window: { sessionStorage: store }, AbortSignal,
    fetch: async url => { calls++; assert.equal(url, '/api/country'); return { ok: true, json: async () => ({ countryCode: 'PK' }) }; },
  });
  assert.deepEqual(await Promise.all([mod.getVisitorCountry(), mod.getVisitorCountry()]), ['PK', 'PK']);
  assert.equal(await mod.getVisitorCountry(), 'PK');
  assert.equal(store.getItem('visitorCountry'), 'PK');
  assert.equal(calls, 1);
});
test('country lookup uses valid session cache without a network request', async () => {
  const mod = await load('lib/visitorCountry.js', {
    window: { sessionStorage: storage('GB') }, fetch: () => { throw new Error('Unexpected network call'); }, AbortSignal,
  });
  assert.equal(await mod.getVisitorCountry(), 'GB');
});
test('failed country lookup retries rather than caching the fallback', async () => {
  let calls = 0;
  const store = storage();
  const mod = await load('lib/visitorCountry.js', {
    window: { sessionStorage: store }, AbortSignal,
    fetch: async () => { calls++; if (calls === 1) throw new Error('offline'); return { ok: true, json: async () => ({ countryCode: 'CA' }) }; },
  });
  assert.equal(await mod.getVisitorCountry(), 'US');
  assert.equal(store.getItem('visitorCountry'), undefined);
  assert.equal(await mod.getVisitorCountry(), 'CA');
  assert.equal(calls, 2);
});
test('blocked session storage does not prevent country detection', async () => {
  const mod = await load('lib/visitorCountry.js', {
    window: { get sessionStorage() { throw new Error('denied'); } }, AbortSignal,
    fetch: async () => ({ ok: true, json: async () => ({ countryCode: 'AU' }) }),
  });
  assert.equal(await mod.getVisitorCountry(), 'AU');
});
test('Fluid migration retains the existing 15-second request duration safeguard', () => {
  const config = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
  assert.equal(config.fluid, true);
  assert.equal(config.functions['app/**/*'].maxDuration, 15);
});

test('Vercel CSP permits AdSense without the affiliate script', () => {
  const config = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
  const header = config.headers
    .flatMap(rule => rule.headers)
    .find(item => item.key.toLowerCase() === 'content-security-policy');
  const directives = Object.fromEntries(header.value.split(';').map(directive => {
    const [name, ...sources] = directive.trim().split(/\s+/);
    return [name, sources];
  }));
  for (const name of ['script-src', 'script-src-elem']) {
    assert.ok(directives[name].includes('pagead2.googlesyndication.com'));
  }
});
