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

function load(path, imports = {}, globals = {}) {
  const source = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    fileName: path.endsWith('EmailManagement.js') ? 'EmailManagement.jsx' : path,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const exports = {};
  vm.runInNewContext(source, {
    exports, Buffer, URL, Date, console, process: { env }, ...globals,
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
  function matchingContacts(filter) {
    return [...contacts.values()].filter(item =>
      (!filter.categories || item.categories.includes(filter.categories)) &&
      (!filter._id || filter._id.$in.includes(item._id)) &&
      (!filter.createdAt || item.createdAt >= filter.createdAt.$gte) &&
      (!filter.$or || filter.$or.some(condition => {
        const [field, regex] = Object.entries(condition)[0];
        return new RegExp(regex.$regex, regex.$options).test(item[field] || '');
      })));
  }
  let now = Date.now();
  let nextAllowedAt = 0;
  const settings = { email: 'sender@example.com', password: helpers.encryptPassword('secret') };
  const db = {
    collection(name) {
      if (name === 'xadmins') return { findOne: async () => ({ role: 'admin' }) };
      if (name === 'email_campaigns') return {
        findOne: async query => campaigns.get(query._id.toString()) || null,
        find(query) {
          const ids = query._id.$in.map(item => item.toString());
          return { toArray: async () => [...campaigns.values()].filter(item => ids.includes(item._id.toString())) };
        },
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
          let items = matchingContacts(filter);
          return {
            limit(count) { items = items.slice(0, count); return this; },
            sort() { return this; },
            async toArray() { return items; },
          };
        },
        aggregate(pipeline) {
          assert.equal(pipeline[2].$lookup.from, 'email_deliveries');
          assert.equal(pipeline[2].$lookup.localField, 'email');
          assert.equal(pipeline[2].$lookup.foreignField, 'email');
          assert.equal(pipeline[2].$lookup.pipeline[0].$group.attemptCount.$sum, 1);
          const [field, condition] = Object.entries(pipeline[4].$match)[0];
          const key = field.split('.')[1];
          let items = matchingContacts(pipeline[0].$match).sort((a, b) => a.email.localeCompare(b.email));
          items = items.map(contact => {
            const records = [...deliveries.values()].filter(item => item.email === contact.email);
            return { ...contact, deliveryHistory: {
              attemptCount: records.length,
              acceptedCount: records.filter(item => item.status === 'sent').length,
              unconfirmedCount: records.filter(item => ['uncertain', 'sending'].includes(item.status)).length,
              lastAttemptAt: records.reduce((date, item) => !date || item.updatedAt > date ? item.updatedAt : date, null),
            } };
          }).filter(item => typeof condition === 'number'
            ? item.deliveryHistory[key] === condition : item.deliveryHistory[key] >= condition.$gte);
          return { toArray: async () => items.slice(0, pipeline[5].$limit) };
        },
        async bulkWrite(operations) {
          let upsertedCount = 0;
          const upsertedIds = {};
          for (const [index, { updateOne }] of operations.entries()) {
            if (!contacts.has(updateOne.filter._id)) {
              contacts.set(updateOne.filter._id, { _id: updateOne.filter._id, ...updateOne.update.$setOnInsert });
              upsertedIds[index] = updateOne.filter._id;
              upsertedCount++;
            }
          }
          return { upsertedCount, upsertedIds };
        },
        async updateOne(query, update) {
          const item = contacts.get(query._id);
          if (!item) return { matchedCount: 0 };
          Object.assign(item, update.$set);
          return { matchedCount: 1 };
        },
      };
      if (name === 'email_send_control') return {
        async updateOne() {},
        async findOneAndUpdate(query, pipeline) {
          assert.equal(query.$expr.$lte[1], '$$NOW');
          assert.equal(pipeline[0].$set.nextAllowedAt.$add[1], 10000);
          if (now < nextAllowedAt) return null;
          nextAllowedAt = now + 10000;
          return { nextAllowedAt: new Date(nextAllowedAt) };
        },
      };
      if (name === 'email_settings') return {
        findOne: async () => settings,
        async updateOne(query, update) { Object.assign(settings, update.$set); },
      };
      if (name === 'email_deliveries') return {
        async createIndex() {},
        async findOne(query) { return deliveries.get(query._id) || null; },
        find(filter) {
          let items = [...deliveries.values()].filter(item =>
            (!filter.campaignId || item.campaignId === filter.campaignId) &&
            (!filter.email || item.email === filter.email));
          return {
            sort() { items.sort((a, b) => b.updatedAt - a.updatedAt); return this; },
            limit(count) { items = items.slice(0, count); return this; },
            toArray: async () => items,
          };
        },
        aggregate(pipeline) {
          const emails = pipeline[0].$match.email.$in;
          const results = new Map();
          for (const item of deliveries.values()) {
            if (!emails.includes(item.email)) continue;
            const result = results.get(item.email) || {
              _id: item.email, acceptedCount: 0, unconfirmedCount: 0, lastAttemptAt: null,
            };
            if (item.status === 'sent') result.acceptedCount++;
            if (['sending', 'uncertain'].includes(item.status)) result.unconfirmedCount++;
            if (!result.lastAttemptAt || item.updatedAt > result.lastAttemptAt) result.lastAttemptAt = item.updatedAt;
            results.set(item.email, result);
          }
          return { toArray: async () => [...results.values()] };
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
  const NextResponse = { json: (body, options = {}) => ({
    body, status: options.status || 200, headers: new Headers(options.headers),
  }) };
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
    request, advance: ms => { now += ms; }, setUser: value => { user = value; } };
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
  assert.deepEqual(Array.from(imported.body.newEmails), ['new@example.com']);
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

test('contact edits replace fields without changing the address or campaign snapshot', async () => {
  const app = setup(async () => ({ accepted: [], rejected: [] }));
  const response = await app.route.POST(app.request({
    action: 'editContact', email: 'A@example.com', companyName: 'Updated', website: '', category: '',
  }));
  assert.equal(response.status, 200);
  const contact = app.contacts.get('a@example.com');
  assert.equal(contact.companyName, 'Updated');
  assert.equal(contact.website, '');
  assert.equal(contact.categories.length, 0);
  assert.equal(app.campaigns.get(app.campaignId).recipients[0].companyName, 'Acme');
  assert.equal((await app.route.POST(app.request({
    action: 'editContact', email: 'missing@example.com', companyName: '', website: '', category: '',
  }))).status, 404);
});

test('contact review distinguishes SMTP acceptance from unconfirmed attempts', async () => {
  const app = setup(async () => ({ accepted: [], rejected: [] }));
  app.deliveries.set('one', { email: 'a@example.com', status: 'sent', updatedAt: new Date(1) });
  app.deliveries.set('two', { email: 'a@example.com', status: 'uncertain', updatedAt: new Date(2) });
  const response = await app.route.POST(app.request({
    action: 'selectedContacts', emails: ['A@example.com'], search: '', category: '',
  }));
  assert.equal(response.status, 200);
  assert.equal(response.body.contacts.length, 1);
  assert.equal(response.body.contacts[0].deliveryHistory.acceptedCount, 1);
  assert.equal(response.body.contacts[0].deliveryHistory.unconfirmedCount, 1);
});

test('history filters combine with search, category and selected contacts', async () => {
  const app = setup(async () => ({ accepted: [], rejected: [] }));
  for (const [email, category] of [['b@example.com', 'Airbuds'], ['c@example.com', 'Airbuds'],
    ['d@example.com', 'Glass']]) {
    app.contacts.set(email, { _id: email, email, companyName: 'Acme', categories: [category] });
  }
  app.deliveries.set('one', { email: 'a@example.com', status: 'sent', updatedAt: new Date(1) });
  app.deliveries.set('two', { email: 'a@example.com', status: 'uncertain', updatedAt: new Date(2) });
  app.deliveries.set('three', { email: 'b@example.com', status: 'sending', updatedAt: new Date(3) });
  app.deliveries.set('four', { email: 'd@example.com', status: 'sent', updatedAt: new Date(4) });
  app.deliveries.set('five', { email: 'd@example.com', status: 'sent', updatedAt: new Date(5) });
  async function get(query) {
    const request = app.request({});
    request.url = `https://www.example.com/api/dashboard/email?action=contacts&${query}`;
    return app.route.GET(request);
  }
  const emails = response => Array.from(response.body.contacts, item => item.email);
  assert.deepEqual(emails(await get('history=no-attempts&search=Acme&category=Airbuds')), ['c@example.com']);
  assert.deepEqual(emails(await get('history=once&category=Airbuds')), ['a@example.com']);
  assert.deepEqual(emails(await get('history=multiple')), ['d@example.com']);
  assert.deepEqual(emails(await get('history=unconfirmed')), ['a@example.com', 'b@example.com']);
  const selected = await app.route.POST(app.request({ action: 'selectedContacts',
    emails: ['a@example.com', 'c@example.com', 'd@example.com'], history: 'no-attempts' }));
  assert.deepEqual(emails(selected), ['c@example.com']);
  assert.equal((await get('history=invalid')).status, 400);
  assert.equal((await app.route.POST(app.request({ action: 'selectedContacts',
    emails: [], history: { bad: true } }))).status, 400);
});

test('history filter applies before the 1000-contact display limit', async () => {
  const app = setup(async () => ({ accepted: [], rejected: [] }));
  for (let index = 0; index < 1001; index++) {
    const email = `b${String(index).padStart(4, '0')}@example.com`;
    app.contacts.set(email, { _id: email, email, companyName: '', categories: [] });
    app.deliveries.set(email, { email, status: 'sent', updatedAt: new Date(1) });
  }
  const email = 'z@example.com';
  app.contacts.set(email, { _id: email, email, companyName: '', categories: [] });
  const request = app.request({});
  request.url = 'https://www.example.com/api/dashboard/email?action=contacts&history=no-attempts';
  const result = await app.route.GET(request);
  assert.deepEqual(Array.from(result.body.contacts, item => item.email), ['a@example.com', email]);
  assert.equal(result.body.hasMore, false);
  request.url = 'https://www.example.com/api/dashboard/email?action=contacts&history=once';
  const once = await app.route.GET(request);
  assert.equal(once.body.contacts.length, 1000);
  assert.equal(once.body.hasMore, true);
});

test('contact history returns personalized campaign snapshots and flags missing data', async () => {
  const app = setup(async () => ({ accepted: [], rejected: [] }));
  const secondId = new ObjectId();
  app.campaigns.set(secondId.toString(), {
    _id: secondId, name: 'Follow-up', subject: 'Hi {{companyName}}',
    body: 'Visit {{website}}', recipients: [
      { email: 'a@example.com', companyName: 'Earlier name', website: 'https://old.example/' },
    ],
  });
  app.deliveries.set('first', { _id: 'first', campaignId: app.campaignId,
    email: 'a@example.com', status: 'sent', updatedAt: new Date(1) });
  app.deliveries.set('second', { _id: 'second', campaignId: secondId.toString(),
    email: 'a@example.com', status: 'uncertain', updatedAt: new Date(2) });
  app.deliveries.set('missing', { _id: 'missing', campaignId: new ObjectId().toString(),
    email: 'a@example.com', status: 'sending', updatedAt: new Date(3) });
  const request = app.request({});
  request.url = 'https://www.example.com/api/dashboard/email?action=contactHistory&email=A%40example.com';
  const result = await app.route.GET(request);
  assert.equal(result.status, 200);
  assert.equal(result.body.history.length, 3);
  assert.equal(result.body.history[0].campaignName, 'Campaign unavailable');
  assert.equal(result.body.history[0].subject, null);
  assert.equal(result.body.history[1].status, 'uncertain');
  assert.equal(result.body.history[1].subject, 'Hi Earlier name');
  assert.equal(result.body.history[1].body, 'Visit https://old.example/');
  assert.equal(result.body.history[2].status, 'sent');
  assert.equal(result.body.history[2].subject, 'Hello Acme');
});

test('contact history validates addresses and limits results to the latest 100 attempts', async () => {
  const app = setup(async () => ({ accepted: [], rejected: [] }));
  for (let index = 0; index < 101; index++) {
    app.deliveries.set(String(index), { _id: String(index), campaignId: app.campaignId,
      email: 'a@example.com', status: 'sent', updatedAt: new Date(index) });
  }
  const request = app.request({});
  request.url = 'https://www.example.com/api/dashboard/email?action=contactHistory&email=a%40example.com';
  const result = await app.route.GET(request);
  assert.equal(result.body.history.length, 100);
  assert.equal(result.body.hasMore, true);
  assert.equal(result.body.history[0].id, '100');
  assert.equal(result.body.history[99].id, '1');
  request.url = 'https://www.example.com/api/dashboard/email?action=contactHistory';
  assert.equal((await app.route.GET(request)).status, 400);
});

test('contact history button loads and displays recorded message details', async () => {
  const state = [];
  state[1] = [{ email: 'a@example.com', companyName: 'Acme', categories: [],
    deliveryHistory: { acceptedCount: 1, unconfirmedCount: 0, lastAttemptAt: null } }];
  const refs = [];
  let stateIndex = 0;
  let refIndex = 0;
  let requestedUrl;
  const React = {
    useState(initial) {
      const index = stateIndex++;
      if (!(index in state)) state[index] = typeof initial === 'function' ? initial() : initial;
      return [state[index], value => { state[index] = typeof value === 'function' ? value(state[index]) : value; }];
    },
    useRef(initial) {
      const index = refIndex++;
      if (!(index in refs)) refs[index] = { current: initial };
      return refs[index];
    },
    useEffect() {}, useMemo: fn => fn(), useCallback: fn => fn,
  };
  const jsx = (type, props) => ({ type, props });
  const component = load('app/admin/EmailManagement.js', {
    react: React, 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: Symbol('Fragment') },
  }, {
    fetch: async url => {
      requestedUrl = url;
      return { ok: true, json: async () => ({ history: [{
        id: 'one', campaignName: 'First', status: 'sent', subject: 'Hello Acme', body: 'Message to Acme',
      }], hasMore: false }) };
    },
  }).default;
  function render() { stateIndex = 0; refIndex = 0; return component(); }
  let tree = render();
  await findElement(tree, item => item.type === 'button' && item.props.children === 'View history').props.onClick();
  assert.equal(requestedUrl, '/api/dashboard/email?action=contactHistory&email=a%40example.com');
  tree = render();
  assert.ok(findElement(tree, item => item.type === 'pre' && item.props.children === 'Message to Acme'));
  assert.ok(findElement(tree, item => item.type === 'strong' && item.props.children === 'First'));
});

test('history filter searches all contacts and replaces the old selection with visible results', async () => {
  const state = [];
  state[1] = [{ email: 'old@example.com', categories: [], deliveryHistory: { acceptedCount: 1 } }];
  state[5] = new Set(['old@example.com']);
  state[6] = true;
  const refs = [];
  const effects = [];
  let stateIndex = 0;
  let refIndex = 0;
  let requestedUrl;
  const React = {
    useState(initial) {
      const index = stateIndex++;
      if (!(index in state)) state[index] = typeof initial === 'function' ? initial() : initial;
      return [state[index], value => { state[index] = typeof value === 'function' ? value(state[index]) : value; }];
    },
    useRef(initial) {
      const index = refIndex++;
      if (!(index in refs)) refs[index] = { current: initial };
      return refs[index];
    },
    useEffect: fn => effects.push(fn), useMemo: fn => fn(), useCallback: fn => fn,
  };
  const jsx = (type, props) => ({ type, props });
  const component = load('app/admin/EmailManagement.js', {
    react: React, 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: Symbol('Fragment') },
  }, {
    fetch: async url => {
      requestedUrl = url;
      return { ok: true, json: async () => ({ contacts: [{
        email: 'new@example.com', categories: [], deliveryHistory: { acceptedCount: 0, unconfirmedCount: 0 },
      }], hasMore: false }) };
    },
    setTimeout: fn => { fn(); return 1; }, clearTimeout() {},
  }).default;
  function render() { stateIndex = 0; refIndex = 0; effects.length = 0; return component(); }
  let tree = render();
  const label = findElement(tree, item => item.type === 'label' &&
    Array.isArray(item.props.children) && item.props.children[0] === 'Filter email history');
  findElement(label, item => item.type === 'select').props.onChange({ target: { value: 'no-attempts' } });
  assert.equal(state[1].length, 0);
  assert.equal(state[6], false);
  tree = render();
  effects[2]();
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(requestedUrl.includes('history=no-attempts'));
  tree = render();
  findElement(tree, item => item.type === 'button' && item.props.children === 'Select only visible').props.onClick();
  assert.deepEqual(Array.from(state[5]), ['new@example.com']);
  assert.equal(state[7], 'selected');
});

test('server spaces different campaigns by ten seconds without claiming blocked deliveries', async () => {
  let sends = 0;
  const app = setup(async () => { sends++; return { accepted: ['a@example.com'], rejected: [] }; });
  const secondId = new ObjectId().toString();
  app.campaigns.set(secondId, { ...app.campaigns.get(app.campaignId), _id: new ObjectId(secondId) });
  const first = { action: 'send', id: app.campaignId, email: 'a@example.com' };
  const second = { ...first, id: secondId };
  assert.equal((await app.route.POST(app.request(first))).status, 200);
  let blocked = await app.route.POST(app.request(second));
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get('Retry-After'), '10');
  assert.equal(app.deliveries.size, 1);
  app.advance(9999);
  blocked = await app.route.POST(app.request(second));
  assert.equal(blocked.status, 429);
  app.advance(1);
  assert.equal((await app.route.POST(app.request(second))).status, 200);
  assert.equal(sends, 2);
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

test('client delay waits ten seconds and can be paused', async () => {
  const React = require('react');
  const { waitBetweenEmails } = load('app/admin/EmailManagement.js', {
    react: React, 'react/jsx-runtime': require('react/jsx-runtime'),
  });
  let elapsed = 0;
  assert.equal(await waitBetweenEmails(() => false, 10, async ms => { elapsed += ms; }), true);
  assert.equal(elapsed, 10000);
  elapsed = 0;
  assert.equal(await waitBetweenEmails(() => elapsed >= 2000, 10, async ms => { elapsed += ms; }), false);
  assert.equal(elapsed, 2000);
});

test('campaign UI waits and retries server pacing without duplicating accepted recipients', async () => {
  const state = [];
  state[16] = {
    campaign: { _id: 'campaign', name: 'Test', category: '', recipients: [
      { email: 'a@example.com', companyName: 'A' },
      { email: 'b@example.com', companyName: 'B' },
    ] },
    deliveries: [],
  };
  const refs = [];
  let stateIndex = 0;
  let refIndex = 0;
  let elapsed = 0;
  const sends = [];
  const React = {
    useState(initial) {
      const index = stateIndex++;
      if (!(index in state)) state[index] = typeof initial === 'function' ? initial() : initial;
      return [state[index], value => { state[index] = typeof value === 'function' ? value(state[index]) : value; }];
    },
    useRef(initial) {
      const index = refIndex++;
      if (!(index in refs)) refs[index] = { current: initial };
      return refs[index];
    },
    useEffect() {}, useMemo: fn => fn(), useCallback: fn => fn,
  };
  const jsx = (type, props) => ({ type, props });
  const fetch = async (url, options) => {
    if (options.method === 'POST') {
      const body = JSON.parse(options.body);
      sends.push(body.email);
      if (body.email === 'b@example.com' && sends.filter(email => email === body.email).length === 1) {
        return { ok: false, status: 429, headers: new Headers({ 'Retry-After': '10' }),
          json: async () => ({ error: 'Please wait' }) };
      }
      return { ok: true, headers: new Headers(), json: async () => ({ status: 'sent' }) };
    }
    return { ok: true, headers: new Headers(), json: async () => ({
      campaign: state[16].campaign,
      deliveries: [{ email: 'a@example.com', status: 'sent' }, { email: 'b@example.com', status: 'sent' }],
    }) };
  };
  const component = load('app/admin/EmailManagement.js', {
    react: React, 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: Symbol('Fragment') },
  }, {
    fetch, window: { confirm: () => true },
    setTimeout: (callback, ms) => { elapsed += ms; queueMicrotask(callback); },
  }).default;
  const tree = component();
  const button = findElement(tree, item => item.type === 'button' && item.props.children === 'Send pending');
  await button.props.onClick();
  assert.deepEqual(sends, ['a@example.com', 'b@example.com', 'b@example.com']);
  assert.equal(elapsed, 20000);
});

function findElement(node, predicate) {
  if (!node || typeof node !== 'object') return undefined;
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findElement(child, predicate);
      if (found) return found;
    }
    return undefined;
  }
  if (predicate(node)) return node;
  return findElement(node.props?.children, predicate);
}

test('upload replaces previous selection with only newly inserted emails', async () => {
  for (const newEmails of [['new@example.com'], []]) {
    const state = [];
    state[5] = new Set(['old@example.com']);
    const refs = [];
    let stateIndex = 0;
    let refIndex = 0;
    let created;
    const React = {
      useState(initial) {
        const index = stateIndex++;
        if (!(index in state)) state[index] = typeof initial === 'function' ? initial() : initial;
        return [state[index], value => { state[index] = typeof value === 'function' ? value(state[index]) : value; }];
      },
      useRef(initial) {
        const index = refIndex++;
        if (!(index in refs)) refs[index] = { current: initial };
        return refs[index];
      },
      useEffect() {},
      useMemo: fn => fn(),
      useCallback: fn => fn,
    };
    const jsx = (type, props) => ({ type, props });
    const response = body => ({ ok: true, json: async () => body, headers: new Headers() });
    const fetch = async (url, options) => {
      if (options.method === 'POST') {
        const body = JSON.parse(options.body);
        if (body.action === 'contacts') return response({ added: newEmails.length, skipped: 1, newEmails });
        if (body.action === 'createCampaign') {
          created = body;
          return response({ id: 'campaign', count: newEmails.length });
        }
        throw new Error(`Unexpected action: ${body.action}`);
      }
      if (url.includes('action=overview')) return response({ settings: {}, categories: [], templates: [], campaigns: [] });
      if (url.includes('action=campaign')) return response({ campaign: { _id: 'campaign', recipients: [] }, deliveries: [] });
      throw new Error(`Unexpected URL: ${url}`);
    };
    const component = load('app/admin/EmailManagement.js', {
      react: React, 'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: Symbol('Fragment') },
      xlsx: { read: () => ({ SheetNames: ['Contacts'], Sheets: { Contacts: {} } }),
        utils: { sheet_to_json: () => [{ Email: 'new@example.com' }, { Email: 'old@example.com' }] } },
    }, { fetch }).default;
    function render() { stateIndex = 0; refIndex = 0; return component(); }
    let tree = render();
    const file = findElement(tree, item => item.type === 'input' && item.props.type === 'file');
    await file.props.onChange({ target: { files: [{ size: 10, arrayBuffer: async () => new ArrayBuffer(0) }], value: 'file' } });
    tree = render();
    const filter = findElement(tree, item => item.type === 'input' && item.props.type === 'checkbox' &&
      item.props.checked === true);
    assert.ok(filter, 'uploaded selection should be shown');
    const categoryLabel = findElement(tree, item => item.type === 'label' &&
      Array.isArray(item.props.children) && item.props.children[0] === 'Find category');
    const categoryInput = findElement(categoryLabel, item => item.type === 'input');
    categoryInput.props.onChange({ target: { value: 'another category' } });
    tree = render();
    const button = findElement(tree, item => item.type === 'button' && item.props.children === 'Create campaign');
    assert.equal(button.props.disabled, newEmails.length === 0);
    if (newEmails.length) {
      await button.props.onClick();
      assert.deepEqual(created.emails, ['new@example.com']);
      assert.equal(created.category, '');
    }
  }
});
