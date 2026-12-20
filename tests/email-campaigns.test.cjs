/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const crypto = require('node:crypto');
const { ObjectId } = require('mongodb');

const env = {
  EMAIL_CREDENTIALS_KEY: Buffer.alloc(32, 7).toString('base64'),
  EMAIL_HOST: 'smtp.example.com', EMAIL_PORT: '465', JWT_SECRET: 'test',
  NEXT_PUBLIC_SITE_URL: 'https://www.example.com',
};

function load(path, imports = {}) {
  const source = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    fileName: path.endsWith('EmailManagement.js') ? 'EmailManagement.jsx' : path,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  vm.runInNewContext(source, {
    exports, Buffer, URL, Date, console, process: { env },
    require(name) {
      if (name in imports) return imports[name];
      if (name === 'node:crypto') return crypto;
      throw new Error(`Unexpected import: ${name}`);
    },
  });
  return exports;
}

const helpers = load('lib/emailCampaigns.js');

test('import deduplicates emails, merges categories and validates every row', () => {
  const result = helpers.normalizeContacts([
    { email: 'Sales@Example.com', companyName: 'First', website: 'example.com', category: 'Airbuds' },
    { email: ' sales@example.com ', companyName: 'Second', category: 'Wholesale' },
  ], 'Suppliers');
  assert.equal(result.length, 1);
  assert.equal(result[0].email, 'sales@example.com');
  assert.equal(result[0].companyName, 'Second');
  assert.equal(result[0].website, 'https://example.com/');
  assert.deepEqual(Array.from(result[0].categories), ['Suppliers', 'Airbuds', 'Wholesale']);
  assert.throws(() => helpers.normalizeContacts([{ email: 'invalid' }]), /Row 2/);
  assert.throws(() => helpers.normalizeContacts([{ email: 'a@example.com', website: 'file:///etc' }]), /Website/);
});

test('password encryption and personalization do not reveal or recursively expand values', () => {
  const encrypted = helpers.encryptPassword('mail-password');
  assert.notEqual(encrypted.ciphertext, 'mail-password');
  assert.equal(helpers.decryptPassword(encrypted), 'mail-password');
  assert.equal(helpers.personalize('Hello {{companyName}} {{website}}', {
    companyName: '{{email}}', website: 'https://example.com', email: 'a@example.com',
  }), 'Hello {{email}} https://example.com');
  assert.throws(() => helpers.validateTemplate({ name: 'x', subject: 'x\ny', body: 'z' }), /line breaks/);
});

function setup(sendMail) {
  const campaignId = new ObjectId();
  const campaign = {
    _id: campaignId, name: 'Campaign', category: '', subject: 'Hello {{companyName}}', createdAt: new Date(),
    body: 'Website: {{website}}', recipients: [
      { email: 'a@example.com', companyName: 'Acme', website: 'https://acme.example/' },
    ],
  };
  const campaigns = new Map([[campaignId.toString(), campaign]]);
  const contacts = new Map([['a@example.com', {
    _id: 'a@example.com', email: 'a@example.com', companyName: 'Acme',
    website: 'https://acme.example/', categories: ['Airbuds'], createdAt: new Date(0),
  }]]);
  const deliveries = new Map();
  const settings = { email: 'sender@example.com', password: helpers.encryptPassword('secret') };
  const db = {
    collection(name) {
      if (name === 'xadmins') return { findOne: async () => ({ role: 'admin' }) };
      if (name === 'email_campaigns') return {
        findOne: async query => campaigns.get(query._id.toString()) || null,
        async insertOne(doc) {
          const insertedId = new ObjectId();
          campaigns.set(insertedId.toString(), { ...doc, _id: insertedId });
          return { insertedId };
        },
        async updateOne(query, update) {
          const doc = campaigns.get(query._id.toString());
          if (!doc) return { matchedCount: 0 };
          doc.recipients.push(...update.$push.recipients.$each);
          return { matchedCount: 1 };
        },
      };
      if (name === 'email_contacts') return {
        find(filter) {
          let items = [...contacts.values()].filter(item =>
            (!filter.categories || item.categories.includes(filter.categories)) &&
            (!filter._id || filter._id.$in.includes(item._id)) &&
            (!filter.createdAt || item.createdAt >= filter.createdAt.$gte) &&
            (!filter.$or || filter.$or.some(condition => {
              const [field, regex] = Object.entries(condition)[0];
              return new RegExp(regex.$regex, regex.$options).test(item[field] || '');
            })));
          return {
            limit(count) { items = items.slice(0, count); return this; },
            sort() { return this; },
            async toArray() { return items; },
          };
        },
        async bulkWrite(operations) {
          let upsertedCount = 0;
          for (const { updateOne } of operations) {
            if (!contacts.has(updateOne.filter._id)) {
              contacts.set(updateOne.filter._id, { _id: updateOne.filter._id, ...updateOne.update.$setOnInsert });
              upsertedCount++;
            }
          }
          return { upsertedCount };
        },
      };
      if (name === 'email_settings') return {
        findOne: async () => settings,
        async updateOne(query, update) { Object.assign(settings, update.$set); },
      };
      if (name === 'email_deliveries') return {
        async createIndex() {},
        find(filter) {
          return { toArray: async () => [...deliveries.values()].filter(item => item.campaignId === filter.campaignId) };
        },
        async insertOne(doc) {
          if (deliveries.has(doc._id)) { const error = new Error('duplicate'); error.code = 11000; throw error; }
          deliveries.set(doc._id, { ...doc });
        },
        async updateOne(query, update) {
          const doc = deliveries.get(query._id);
          if (!doc) return { matchedCount: 0 };
          Object.assign(doc, update.$set);
          return { matchedCount: 1 };
        },
        async deleteOne(query) {
          const doc = deliveries.get(query._id);
          if (!doc || doc.status !== query.status) return { deletedCount: 0 };
          deliveries.delete(query._id);
          return { deletedCount: 1 };
        },
      };
      throw new Error(`Unexpected collection: ${name}`);
    },
  };
  const NextResponse = { json: (body, options = {}) => ({ body, status: options.status || 200 }) };
  let user = { role: 'admin', userId: new ObjectId().toString() };
  const route = load('app/api/dashboard/email/route.js', {
    'next/server': { NextResponse }, mongodb: { ObjectId },
    jsonwebtoken: { verify: () => user },
    nodemailer: { default: { createTransport: options => {
      assert.equal(options.host, 'smtp.example.com');
      assert.equal(options.auth.pass, 'secret');
      return { sendMail };
    } } },
    '@/lib/mongodb': { connectDB: async () => db },
    '@/lib/emailCampaigns': helpers,
  });
  function request(data, origin = 'https://www.example.com') {
    return {
      headers: new Headers({ host: 'www.example.com', origin }),
      cookies: { get: () => ({ value: 'token' }) },
      text: async () => JSON.stringify(data),
    };
  }
  return { route, campaignId: campaignId.toString(), campaigns, contacts, deliveries, settings,
    request, setUser: value => { user = value; } };
}

test('concurrent sends claim the recipient once and render company fields', async () => {
  let release;
  let started;
  const waiting = new Promise(resolve => { release = resolve; });
  const startedPromise = new Promise(resolve => { started = resolve; });
  let sends = 0;
  const app = setup(async message => {
    sends++;
    assert.equal(message.subject, 'Hello Acme');
    assert.equal(message.text, 'Website: https://acme.example/');
    started();
    await waiting;
    return { accepted: ['a@example.com'], rejected: [], messageId: 'message' };
  });
  const data = { action: 'send', id: app.campaignId, email: 'a@example.com' };
  const first = app.route.POST(app.request(data));
  await startedPromise;
  assert.equal((await app.route.POST(app.request(data))).status, 409);
  release();
  assert.equal((await first).status, 200);
  assert.equal(sends, 1);
  assert.equal([...app.deliveries.values()][0].status, 'sent');
  const getRequest = app.request({});
  getRequest.url = `https://www.example.com/api/dashboard/email?action=campaign&id=${app.campaignId}`;
  const status = await app.route.GET(getRequest);
  assert.equal(status.body.deliveries[0].status, 'sent');
  assert.equal((await app.route.POST(app.request({ ...data, action: 'retryUncertain' }))).status, 409);
});

test('sender credentials are encrypted and changing address requires a new password', async () => {
  const app = setup(async () => ({ accepted: [], rejected: [] }));
  const denied = await app.route.POST(app.request({ action: 'settings', email: 'new@example.com', password: '' }));
  assert.equal(denied.status, 400);
  const saved = await app.route.POST(app.request({
    action: 'settings', email: 'new@example.com', password: 'new-mail-secret',
  }));
  assert.equal(saved.status, 200);
  assert.equal(app.settings.email, 'new@example.com');
  assert.equal(helpers.decryptPassword(app.settings.password), 'new-mail-secret');
  assert.equal(JSON.stringify(saved).includes('new-mail-secret'), false);
});

test('saving credentials reports a missing server encryption key without exposing secrets', async () => {
  const app = setup(async () => ({ accepted: [], rejected: [] }));
  const key = env.EMAIL_CREDENTIALS_KEY;
  delete env.EMAIL_CREDENTIALS_KEY;
  try {
    const result = await app.route.POST(app.request({
      action: 'settings', email: 'new@example.com', password: 'new-mail-secret',
    }));
    assert.equal(result.status, 503);
    assert.match(result.body.error, /EMAIL_CREDENTIALS_KEY/);
    assert.equal(JSON.stringify(result).includes('new-mail-secret'), false);
  } finally {
    env.EMAIL_CREDENTIALS_KEY = key;
  }
});

test('ambiguous SMTP failure is not automatically retried and writes require an admin and same origin', async () => {
  let sends = 0;
  const app = setup(async () => { sends++; throw new Error('connection lost'); });
  const data = { action: 'send', id: app.campaignId, email: 'a@example.com' };
  const proxied = app.request({ action: 'unknown' });
  proxied.headers.set('host', 'localhost:3001');
  assert.equal((await app.route.POST(proxied)).status, 400);
  assert.equal((await app.route.POST(app.request(data, 'https://evil.example'))).status, 403);
  app.setUser({ role: 'superuser', userId: new ObjectId().toString() });
  assert.equal((await app.route.POST(app.request(data))).status, 403);
  app.setUser({ role: 'admin', userId: new ObjectId().toString() });
  assert.equal((await app.route.POST(app.request(data))).status, 502);
  assert.equal((await app.route.POST(app.request(data))).status, 409);
  assert.equal(sends, 1);
  assert.equal([...app.deliveries.values()][0].status, 'uncertain');
  assert.equal((await app.route.POST(app.request({ ...data, action: 'retryUncertain' }))).status, 200);
  assert.equal(app.deliveries.size, 0);
});

test('import skips existing addresses, and a campaign targets only selected contacts', async () => {
  const app = setup(async () => ({ accepted: ['a@example.com'], rejected: [] }));
  const imported = await app.route.POST(app.request({
    action: 'contacts',
    contacts: [
      { email: 'A@example.com', companyName: 'Should not overwrite', category: 'Other' },
      { email: 'new@example.com', companyName: 'New', category: 'Airbuds' },
      { email: 'NEW@example.com', companyName: 'New', category: 'Airbuds' },
    ],
  }));
  assert.equal(imported.status, 200);
  assert.equal(imported.body.added, 1);
  assert.equal(imported.body.skipped, 2);
  assert.equal(app.contacts.get('a@example.com').companyName, 'Acme');
  assert.deepEqual(app.contacts.get('a@example.com').categories, ['Airbuds']);
  const created = await app.route.POST(app.request({
    action: 'createCampaign', name: 'Selected', subject: 'Hello', body: 'Message',
    category: 'Airbuds', emails: ['new@example.com'],
  }));
  assert.equal(created.status, 200);
  assert.equal(created.body.count, 1);
  assert.equal(app.campaigns.get(created.body.id).recipients[0].email, 'new@example.com');
  const tooMany = await app.route.POST(app.request({
    action: 'createCampaign', name: 'Large', subject: 'Hello', body: 'Message',
    category: '', emails: Array.from({ length: 1001 }, (_, i) => `person${i}@example.com`),
  }));
  assert.equal(tooMany.status, 400);
});

test('sync adds only new matching contacts and keeps previously selected recipients', async () => {
  const app = setup(async () => ({ accepted: [], rejected: [] }));
  app.contacts.set('old@example.com', {
    _id: 'old@example.com', email: 'old@example.com', categories: [], createdAt: new Date(0),
  });
  app.contacts.set('new@example.com', {
    _id: 'new@example.com', email: 'new@example.com', categories: [],
    createdAt: new Date(Date.now() + 1000),
  });
  const result = await app.route.POST(app.request({ action: 'syncCampaign', id: app.campaignId }));
  assert.equal(result.status, 200);
  assert.equal(result.body.added, 1);
  const emails = app.campaigns.get(app.campaignId).recipients.map(item => item.email);
  assert.deepEqual(Array.from(emails), ['a@example.com', 'new@example.com']);
});

test('contact search filters by category and treats search text literally', async () => {
  const app = setup(async () => ({ accepted: [], rejected: [] }));
  app.contacts.set('b@example.com', {
    _id: 'b@example.com', email: 'b@example.com', companyName: 'Acme Plus', categories: ['Glass'],
  });
  const request = app.request({});
  request.url = 'https://www.example.com/api/dashboard/email?action=contacts&category=Airbuds&search=Acme';
  const result = await app.route.GET(request);
  assert.equal(result.status, 200);
  assert.equal(result.body.contacts.length, 1);
  assert.equal(result.body.contacts[0].email, 'a@example.com');
  request.url = 'https://www.example.com/api/dashboard/email?action=contacts&search=.*';
  assert.equal((await app.route.GET(request)).body.contacts.length, 0);
});

test('campaign accepts 1000 recipients but rejects 1001', async () => {
  const app = setup(async () => ({ accepted: [], rejected: [] }));
  for (let i = 1; i < 1000; i++) {
    const email = `contact${i}@example.com`;
    app.contacts.set(email, { _id: email, email, categories: [], createdAt: new Date(0) });
  }
  const request = { action: 'createCampaign', name: 'Large', subject: 'Hi', body: 'Hello', category: '' };
  assert.equal((await app.route.POST(app.request(request))).body.count, 1000);
  app.contacts.set('extra@example.com', { _id: 'extra@example.com', email: 'extra@example.com', categories: [] });
  assert.equal((await app.route.POST(app.request(request))).status, 400);
});

test('admin email screen renders search, account, template and campaign controls', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const component = load('app/admin/EmailManagement.js', {
    react: React, 'react/jsx-runtime': require('react/jsx-runtime'),
  }).default;
  const html = renderToStaticMarkup(React.createElement(component));
  for (const label of ['Sending account', 'Download Excel format', 'Find category', 'Message templates', 'Create campaign']) {
    assert.ok(html.includes(label), `Missing ${label}`);
  }
});
