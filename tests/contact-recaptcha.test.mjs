import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

async function loadContact(verification) {
  let sent = 0;
  const context = vm.createContext({
    Response, URLSearchParams, Date,
    process: { env: { NODE_ENV: 'production', RECAPTCHA_SECRET_KEY: 'test-secret' } },
    console: { error() {}, log() {} },
    fetch: async () => ({ ok: true, json: async () => verification }),
  });
  const verifier = new vm.SourceTextModule(fs.readFileSync('lib/recaptcha.js', 'utf8'), { context });
  const route = new vm.SourceTextModule(fs.readFileSync('app/api/contact/route.js', 'utf8'), { context });
  await route.link(async (name) => {
    if (name === '@/lib/recaptcha') return verifier;
    assert.equal(name, 'nodemailer');
    return new vm.SyntheticModule(['default'], function () {
      this.setExport('default', {
        createTransport: () => ({ sendMail: async () => ({ messageId: String(++sent) }) }),
      });
    }, { context });
  });
  await route.evaluate();
  return {
    post: (token) => route.namespace.POST({
      json: async () => ({ name: 'Test', email: 'test@example.com', subject: 'Test', message: 'Hello there', captchaToken: token }),
    }),
    sent: () => sent,
  };
}

test('contact rejects missing or invalid v3 verification without sending email', async () => {
  for (const [result, token] of [
    [{ success: true, score: 0.9, action: 'contact', hostname: 'www.devicedecode.com' }, undefined],
    [{ success: false }, 'token'],
    [{ success: true, score: 0.4, action: 'contact', hostname: 'www.devicedecode.com' }, 'token'],
    [{ success: true, score: 0.9, action: 'other', hostname: 'www.devicedecode.com' }, 'token'],
    [{ success: true, score: 0.9, action: 'contact', hostname: 'other.example' }, 'token'],
  ]) {
    const contact = await loadContact(result);
    assert.equal((await contact.post(token)).status, 403);
    assert.equal(contact.sent(), 0);
  }
});

test('verified contact submission sends both emails', async () => {
  const contact = await loadContact({ success: true, score: 0.9, action: 'contact', hostname: 'www.devicedecode.com' });
  assert.equal((await contact.post('token')).status, 200);
  assert.equal(contact.sent(), 2);
});

test('offline retries obtain a fresh token per message and retain rejected messages', async () => {
  let saved = JSON.stringify([{ name: 'first' }, { name: 'second' }]);
  let issued = 0;
  const tokens = [];
  const context = vm.createContext({
    window: {},
    localStorage: {
      getItem: () => saved,
      setItem: (_, value) => { saved = value; },
      removeItem: () => { saved = null; },
    },
    console: { error() {} },
    fetch: async (_, options) => {
      tokens.push(JSON.parse(options.body).captchaToken);
      return { ok: tokens.length === 1, status: tokens.length === 1 ? 200 : 403 };
    },
  });
  const sync = new vm.SourceTextModule(fs.readFileSync('utils/offlineSync.js', 'utf8'), { context });
  await sync.link(async (name) => {
    assert.equal(name, './contactRecaptcha');
    return new vm.SyntheticModule(['getContactCaptchaToken'], function () {
      this.setExport('getContactCaptchaToken', async () => `token-${++issued}`);
    }, { context });
  });
  await sync.evaluate();
  const result = await sync.namespace.syncOfflineForms();
  assert.deepEqual(tokens, ['token-1', 'token-2']);
  assert.equal(result.submitted, 1);
  assert.equal(result.remaining, 1);
  assert.deepEqual(JSON.parse(saved), [{ name: 'second' }]);
});
