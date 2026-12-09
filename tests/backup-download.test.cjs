const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { BSON, ObjectId, Long } = require('mongodb');
const JSZip = require('jszip');
const { NextResponse } = require('next/server');

async function load(file, imports = {}, globals = {}) {
  const context = vm.createContext({ console: { error() {} }, URL, URLSearchParams, Buffer, Response, ReadableStream, ...globals });
  const module = new vm.SourceTextModule(fs.readFileSync(file, 'utf8'), { context });
  await module.link(async name => {
    assert.ok(imports[name], `Unexpected import ${name}`);
    return new vm.SyntheticModule(Object.keys(imports[name]), function () {
      for (const [key, value] of Object.entries(imports[name])) this.setExport(key, value);
    }, { context });
  });
  await module.evaluate();
  return module.namespace;
}

async function setup(data = {}) {
  const reads = [];
  const writes = [];
  let closed = 0;
  const db = {
    listCollections: () => ({ toArray: async () => [...Object.keys(data), 'backup_meta', 'system.views'].map(name => ({ name })) }),
    collection(name) {
      return {
        find(filter, options) {
          assert.equal(options.maxTimeMS, 8000);
          let limit;
          const cursor = {
            sort(order) { assert.equal(order._id, 1); return this; },
            limit(value) { limit = value; return this; },
            batchSize(value) { assert.equal(value, 10); return this; },
            async *[Symbol.asyncIterator]() {
              reads.push(name);
              let documents = data[name] || [];
              if (filter.$expr) {
                const lastId = filter.$expr.$gt[1].$literal;
                const lastIndex = documents.findIndex(d => BSON.EJSON.stringify(d._id) === BSON.EJSON.stringify(lastId));
                assert.ok(lastIndex >= 0, 'Continuation must be a real BSON document ID');
                documents = documents.slice(lastIndex + 1);
              }
              for (const document of documents.slice(0, limit)) yield document;
            },
            async close() { closed++; }
          };
          return cursor;
        },
        async updateOne(...args) { writes.push({ name, args }); }
      };
    }
  };
  const route = await load('app/api/dashboard/backup/route.js', {
    'next/server': { NextResponse }, mongodb: { BSON },
    jsonwebtoken: { verify: token => ({ role: token }) },
    '@/lib/mongodb': { connectDB: async () => db }
  }, { process: { env: { JWT_SECRET: 'unit-test-only', MONGODB_DB: 'test' } } });
  const request = (params = {}, role = 'admin', body) => ({
    url: `https://example.com/api/dashboard/backup?${new URLSearchParams(params)}`,
    cookies: { get: () => role ? { value: role } : undefined },
    json: async () => body
  });
  const fetch = async (url, options) => {
    assert.equal(options.credentials, 'include');
    assert.equal(options.cache, 'no-store');
    const params = Object.fromEntries(new URL(url, 'https://example.com').searchParams);
    return options.method === 'POST'
      ? route.POST(request(params, 'admin', JSON.parse(options.body)))
      : route.GET(request(params));
  };
  const client = await load('app/admin/backup/download.js', {}, { fetch });
  return { route, request, client, reads, writes, closed: () => closed };
}

test('manifest does not scan documents or mark an unfinished backup successful', async () => {
  const { route, request, reads, writes } = await setup({ users: [], mobiles: [] });
  const response = await route.GET(request());
  const result = await response.json();
  assert.deepEqual(result.collections, ['users', 'mobiles']);
  assert.equal(response.headers.get('cache-control'), 'no-store, max-age=0');
  assert.deepEqual(reads, []);
  assert.deepEqual(writes, []);
});

test('end-to-end paged download preserves every document and BSON value, including empty collections', async () => {
  const users = Array.from({ length: 123 }, (_, index) => ({
    _id: new ObjectId(index.toString(16).padStart(24, '0')),
    createdAt: new Date('2026-01-01T00:00:00Z'), name: `user-${index}`
  }));
  const { client, reads, writes, closed } = await setup({ users, empty: [] });
  const progress = [];
  const result = await client.downloadBackup((...args) => progress.push(args));
  assert.equal(result.files.users.length, 123);
  assert.equal(result.files.empty.length, 0);
  const zip = new JSZip();
  for (const [name, documents] of Object.entries(result.files)) {
    zip.file(`${name}.json`, JSON.stringify(documents, null, 2));
  }
  const archive = await JSZip.loadAsync(await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  const restored = BSON.EJSON.deserialize(JSON.parse(await archive.file('users.json').async('string')));
  assert.deepEqual(restored, users);
  assert.deepEqual(JSON.parse(await archive.file('empty.json').async('string')), []);
  assert.deepEqual(reads, ['users', 'users', 'users', 'empty']);
  assert.equal(closed(), 4);
  assert.equal(progress.length, 4);
  assert.equal(writes.length, 0);
  await client.recordBackupCompletion(result);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].name, 'backup_meta');
  assert.equal(writes[0].args[1].$set.collections[0].count, 123);
});

test('pages are byte-bounded as well as document-bounded; no documents are lost at the boundary', async () => {
  const docs = [0, 1, 2].map(_id => ({ _id, text: 'x'.repeat(2 * 1024 * 1024) }));
  const { client, reads } = await setup({ articles: docs });
  const result = await client.downloadBackup(() => {});
  assert.deepEqual(BSON.EJSON.deserialize(result.files.articles), docs);
  assert.equal(reads.length, 3);
});

test('auth applies to both reads and completion, before accessing data', async () => {
  const { route, request, reads, writes } = await setup({ users: [] });
  for (const role of [undefined, 'user', 'superuser']) {
    for (const method of ['GET', 'POST']) {
      assert.equal((await route[method](request({}, role || null))).status, 401);
    }
  }
  assert.deepEqual(reads, []);
  assert.deepEqual(writes, []);
});

test('invalid names and malformed cursors are rejected without reading a collection', async () => {
  const { route, request, reads } = await setup();
  for (const collection of ['backup_meta', 'system.views', '../users', '$bad', '']) {
    assert.equal((await route.GET(request({ collection }))).status, 400);
  }
  assert.equal((await route.GET(request({ collection: 'users', after: '{bad' }))).status, 400);
  assert.deepEqual(reads, []);
});

test('large news documents download completely without a 413 and retain ZIP compatibility', async () => {
  const docs = [
    { _id: new ObjectId(), title: 'Before' },
    { _id: new ObjectId(), title: 'Large article', data: 'خبر📱'.repeat(700000) },
    { _id: new ObjectId(), title: 'After' }
  ];
  const { client, closed, writes, reads } = await setup({ news: docs });
  const result = await client.downloadBackup(() => {});
  assert.deepEqual(Array.from(result.files.news, document => BSON.EJSON.deserialize(document)), docs);
  const zip = new JSZip();
  zip.file('news.json', new TextEncoder().encode(JSON.stringify(result.files.news, null, 2)));
  const archive = await JSZip.loadAsync(await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  const restored = BSON.EJSON.deserialize(JSON.parse(await archive.file('news.json').async('string')));
  assert.equal(restored.length, docs.length);
  for (let index = 0; index < docs.length; index++) {
    assert.ok(restored[index]._id.equals(docs[index]._id));
    assert.equal(restored[index].title, docs[index].title);
    assert.equal(restored[index].data?.length, docs[index].data?.length);
    assert.equal(require('node:crypto').createHash('sha256').update(restored[index].data || '').digest('hex'),
      require('node:crypto').createHash('sha256').update(docs[index].data || '').digest('hex'));
  }
  assert.deepEqual(reads, ['news', 'news', 'news']);
  assert.equal(closed(), 3);
  assert.equal(writes.length, 0);
});

test('non-JSON platform timeout is reported clearly and is not retried automatically', async () => {
  let calls = 0;
  const client = await load('app/admin/backup/download.js', {}, {
    fetch: async () => { calls++; return { ok: false, status: 504, json: async () => { throw new SyntaxError('not JSON'); } }; }
  });
  await assert.rejects(client.downloadBackup(() => {}), /HTTP 504/);
  assert.equal(calls, 1);
});


test('continuation preserves 64-bit IDs without rounding', async () => {
  const docs = Array.from({ length: 51 }, (_, index) => ({
    _id: Long.fromString('9007199254740993').add(index)
  }));
  const { route, request } = await setup({ entries: docs });
  const page = await (await route.GET(request({ collection: 'entries' }))).json();
  const id = BSON.EJSON.parse(page.nextCursor, { relaxed: false });
  assert.ok(Long.isLong(id));
  assert.ok(id.equals(docs[49]._id));
});


for (const position of ['only', 'first', 'last']) {
  test(`oversized document on ${position} page streams in bounded chunks and keeps its continuation`, async () => {
    const large = { _id: 2, body: 'م📱'.repeat(900000) };
    const docs = position === 'only' ? [large]
      : position === 'first' ? [large, { _id: 3 }] : [{ _id: 1 }, large];
    const { route, request, closed } = await setup({ news: docs });
    const params = { collection: 'news' };
    if (position === 'last') params.after = BSON.EJSON.stringify(1);
    const response = await route.GET(request(params));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
    assert.equal(response.headers.get('content-length'), null);
    assert.equal(response.headers.get('cache-control'), 'no-store, max-age=0');
    assert.equal(closed(), 1, 'Database cursor is already closed before streaming to client');
    const reader = response.body.getReader();
    const chunks = [];
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      assert.ok(value.byteLength > 0 && value.byteLength <= 64 * 1024);
      chunks.push(value);
    }
    assert.ok(chunks.length > 1);
    const result = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    assert.deepEqual(result.documents, [large]);
    assert.equal(result.nextCursor, position === 'first' ? BSON.EJSON.stringify(2, { relaxed: false }) : null);
    if (result.nextCursor) {
      const next = await (await route.GET(request({ collection: 'news', after: result.nextCursor }))).json();
      assert.deepEqual(next.documents, [{ _id: 3 }]);
      assert.equal(next.nextCursor, null);
    }
  });
}
