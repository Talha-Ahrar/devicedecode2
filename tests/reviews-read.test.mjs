import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

async function loadReviews({ reviews = [], userId, dbError } = {}) {
  const context = vm.createContext({
    URL,
    Date,
    process: { env: { JWT_SECRET: 'test' } },
    console: { error() {} },
  });
  let writes = 0;
  const db = {
    collection(name) {
      if (name === 'reviews') {
        return {
          aggregate: () => ({
            toArray: async () => {
              if (dbError) throw dbError;
              return reviews;
            },
          }),
        };
      }
      return { updateOne: async () => { writes++; } };
    },
  };
  const imports = {
    'next/server': {
      NextResponse: {
        json: (body, options = {}) => ({ body, status: options.status || 200 }),
      },
    },
    '@/lib/mongodb': { connectDB: async () => db },
    mongodb: { ObjectId: class ObjectId {} },
    'next/headers': {
      cookies: async () => ({ get: () => userId ? { value: 'token' } : undefined }),
    },
    jsonwebtoken: { default: { verify: () => ({ userId }) } },
  };
  const routeModule = new vm.SourceTextModule(
    fs.readFileSync('app/ClientApi/openapi/reviews/route.js', 'utf8'),
    { context },
  );
  await routeModule.link(async (name) => {
    const exports = imports[name];
    assert.ok(exports, `Unexpected import: ${name}`);
    return new vm.SyntheticModule(Object.keys(exports), function () {
      for (const [key, value] of Object.entries(exports)) this.setExport(key, value);
    }, { context });
  });
  await routeModule.evaluate();
  return {
    get: () => routeModule.namespace.GET({ url: 'https://example.com/reviews?mobileSlug=phone' }),
    writes: () => writes,
  };
}

test('empty reviews are a successful response without a user activity write', async () => {
  const api = await loadReviews({ userId: 'not-an-object-id' });
  const response = await api.get();
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.reviews.length, 0);
  assert.equal(response.body.userReview, null);
  assert.equal(api.writes(), 0);
});

test('review reads still identify the authenticated user review', async () => {
  const review = { userId: 'user-1', overall: 4, ratings: { processor: 4 } };
  const api = await loadReviews({ userId: 'user-1', reviews: [review] });
  const response = await api.get();
  assert.equal(response.body.userReview, review);
  assert.equal(response.body.averageRatings.overall, 4);
  assert.equal(api.writes(), 0);
});

test('database failures remain errors rather than empty reviews', async () => {
  const api = await loadReviews({ dbError: new Error('database unavailable') });
  const response = await api.get();
  assert.equal(response.status, 500);
  assert.equal(response.body.success, false);
  assert.equal(response.body.message, 'Failed to fetch reviews');
});
