/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function loadPage(file, imports, fetch, env = {}) {
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const exports = {};
  const context = {
    exports, URLSearchParams, console, fetch,
    process: { env: { NEXT_PUBLIC_SITE_URL: 'https://test.example', NEXT_PUBLIC_API_URL: 'https://test.example', ...env } },
    require(name) {
      if (name === 'react' || name === 'react/jsx-runtime') return require(name);
      if (name === '@/lib/serverApiUrl') return loadPage('lib/serverApiUrl.js', {}, undefined, env);
      if (name in imports) return imports[name];
      throw new Error(`Unexpected import: ${name}`);
    },
  };
  vm.runInNewContext(source, context, { filename: file });
  return exports;
}

test('mobile page links reach server-rendered page 2 and the last page', async () => {
  const calls = [];
  const client = loadPage('app/mobiles/MobileListClient.js', {
    'next/navigation': { useSearchParams: () => new URLSearchParams(), useRouter: () => ({}) },
    'next/dynamic': { default: () => () => null },
    swr: { default: () => ({ mutate() {} }) },
    'lucide-react': new Proxy({}, { get: () => () => null }),
    '@/components/MobileCard': { MobileCard: ({ mobile }) => React.createElement('a', { href: `/mobiles/${mobile.slug}` }, mobile.model) },
    '@/components/SearchDropdown': { default: () => null },
  });
  const page = loadPage('app/mobiles/page.js', {
    './MobileListClient': { default: client.default },
  }, async url => {
    const parsed = new URL(url);
    calls.push(parsed);
    if (parsed.pathname.endsWith('getcat_menu')) return { ok: true, json: async () => ({ success: true, data: [] }) };
    const number = Number(parsed.searchParams.get('page'));
    return { ok: true, json: async () => ({
      success: true,
      data: [{ slug: `phone-${number}`, brand: 'Test', model: `Phone ${number}` }],
      pagination: { currentPage: number, totalItems: 25, itemsPerPage: 12 },
    }) };
  });

  const render = async params => renderToStaticMarkup(await page.default({ searchParams: Promise.resolve(params) }));
  const first = await render({});
  assert.match(first, /href="\/mobiles\?page=2"/);
  assert.match(first, /href="\/mobiles\?page=3"/);
  const second = await render({ page: '2' });
  assert.match(second, /href="\/mobiles\/phone-2"/);
  assert.match(second, /href="\/mobiles\?page=3"/);
  const last = await render({ page: '3' });
  assert.match(last, /href="\/mobiles\/phone-3"/);
  assert.doesNotMatch(last, /Next page/);
  const filtered = await render({ page: '2', search: 'test phone', brand: 'Test' });
  assert.match(filtered, /href="\/mobiles\?brand=Test&amp;search=test\+phone&amp;page=3"/);
  assert.equal(calls.filter(u => u.pathname.endsWith('mobileslist')).at(-1).searchParams.get('search'), 'test phone');
  const meta = await page.generateMetadata({ searchParams: Promise.resolve({ page: '2' }) });
  assert.equal(meta.robots.index, false);
  assert.equal(meta.alternates.canonical, 'https://www.devicedecode.com/mobiles');
});

test('single-phone comparison remains noindex with a self canonical', async () => {
  const page = loadPage('app/compare/[slugs]/page.js', {
    './ComparisonPage': { default: () => null },
    'next/navigation': { redirect: () => {} },
  });
  const meta = await page.generateMetadata({ params: Promise.resolve({ slugs: 'test-phone' }) });
  assert.equal(meta.robots.index, false);
  assert.equal(meta.alternates.canonical, 'https://www.devicedecode.com/compare/test-phone');
  const multi = await page.generateMetadata({ params: Promise.resolve({ slugs: 'b-phone-vs-a-phone' }) });
  assert.equal(multi.robots.index, true);
  assert.equal(multi.alternates.canonical, 'https://www.devicedecode.com/compare/a-phone-vs-b-phone');
});

test('article description uses a complete sentence rather than clipped metadata', async () => {
  const page = loadPage('app/articles/[slug]/page.js', {
    './ArticleViewClient': { default: () => null },
    'next/navigation': { notFound: () => {} },
  }, async () => ({ ok: true, json: async () => ({
    article: { title: 'Test article', metaDescription: 'An unfinished description', content: '<p>A complete opening sentence. Another sentence.</p>' },
  }) }));
  const meta = await page.generateMetadata({ params: Promise.resolve({ slug: 'test-article' }) });
  assert.equal(meta.description, 'A complete opening sentence. Another sentence.');
  assert.equal(meta.robots.index, true);
});

test('phone without reviews does not promise a review or truncate its description', async () => {
  const page = loadPage('app/mobiles/[slug]/page.js', {
    './MobileDetailClient': { default: () => null },
    'next/navigation': { notFound: () => {} },
    '@/lib/mobileVariants.mjs': { getRamStorageVariants: variants => variants || [] },
  }, async () => ({ ok: true, json: async () => ({
    success: true, data: { brand: 'Test', model: 'Phone', seoTitle: 'Test Phone Specifications & Review',
      releaseDate: '2025-01-01', ramStorage: [{ ram: 8, storage: 256 }], prices: [{ price: 500 }] },
  }) }));
  const meta = await page.generateMetadata({ params: Promise.resolve({ slug: 'test-phone' }) });
  assert.doesNotMatch(meta.title, /review/i);
  assert.match(meta.description, /\.$/);
  assert.equal(meta.robots.index, true);
});

test('server-rendered pages use the internal API while retaining public canonicals', async () => {
  const calls = [];
  const env = { INTERNAL_API_URL: 'http://127.0.0.1:3001/' };
  const mobile = loadPage('app/mobiles/[slug]/page.js', {
    './MobileDetailClient': { default: () => null },
    'next/navigation': { notFound: () => {} },
    '@/lib/mobileVariants.mjs': { getRamStorageVariants: () => [] },
  }, async url => {
    calls.push(url);
    return { ok: true, json: async () => ({
      success: true, data: { brand: 'Test', model: 'Phone' },
    }) };
  }, env);
  const mobileMeta = await mobile.generateMetadata({ params: Promise.resolve({ slug: 'test-phone' }) });
  assert.equal(calls[0], 'http://127.0.0.1:3001/ClientApi/openapi/mobiles/test-phone');
  assert.equal(mobileMeta.alternates.canonical, 'https://www.devicedecode.com/mobiles/test-phone');

  const article = loadPage('app/articles/[slug]/page.js', {
    './ArticleViewClient': { default: () => null },
    'next/navigation': { notFound: () => {} },
  }, async url => {
    calls.push(url);
    return { ok: true, json: async () => ({ article: { title: 'Test article' } }) };
  }, env);
  const articleMeta = await article.generateMetadata({ params: Promise.resolve({ slug: 'test-article' }) });
  assert.equal(calls[1], 'http://127.0.0.1:3001/ClientApi/openapi/articles/test-article');
  assert.equal(articleMeta.alternates.canonical, 'https://test.example/articles/test-article');
});

test('server API URL falls back to the public site when no internal URL is configured', () => {
  const helper = loadPage('lib/serverApiUrl.js', {});
  assert.equal(helper.getServerApiBaseUrl('https://test.example/'), 'https://test.example');
});

test('content pages distinguish a missing item from an upstream failure', async () => {
  const cases = [
    ['app/mobiles/[slug]/page.js', {
      './MobileDetailClient': { default: () => null },
      '@/lib/mobileVariants.mjs': { getRamStorageVariants: () => [] },
    }],
    ['app/articles/[slug]/page.js', { './ArticleViewClient': { default: () => null } }],
    ['app/news/[slug]/page.js', { './NewsViewClient': { default: () => null } }],
    ['app/gadgets/[slug]/page.js', { './GadgetViewClient': { default: () => null } }],
  ];

  for (const [file, imports] of cases) {
    imports['next/navigation'] = { notFound: () => { throw new Error('NOT_FOUND'); } };
    const missing = loadPage(file, imports, async () => ({ ok: false, status: 404 }));
    await assert.rejects(missing.default({ params: Promise.resolve({ slug: 'missing' }) }), /NOT_FOUND/);
    const failed = loadPage(file, imports, async () => ({ ok: false, status: 429 }));
    await assert.rejects(failed.default({ params: Promise.resolve({ slug: 'existing' }) }), /API error: 429/i);
  }
});
