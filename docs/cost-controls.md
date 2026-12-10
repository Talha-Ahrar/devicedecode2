# Hosting cost controls

## Deployment changes

- Country lookup is shared between the homepage slider and location component,
  cached only within a browser session, and retried after failures. Never share
  visitor country or authentication responses in a public CDN cache.
- Public article/news/gadget filters no longer enter admin authentication.
  Existing admin JWT verification and crawler listing normalization remain.

## Before merging

Verify the self-hosted release is healthy. Check public
listing search/category filters, admin login/authorization, regional promotions,
mobile detail, articles, comparisons, reviews, publishing and image updates.
Keep Google Analytics, SEO metadata, authentication and database writes enabled.

Local regression checks:

```sh
node --experimental-vm-modules --test tests/cost-safeguards.test.cjs
npx eslint middleware.js lib/visitorCountry.js components/ClientLocation.js components/HeroSlider.js
npm run build
```

After deployment, monitor CPU, memory, transfer, and image transformations.
BotID protection has been removed; review appropriate self-hosted protections.

Known follow-up: mobile public detail mixes content reads with view cookies and
writes; responses setting cookies miss shared CDN caching. Separating tracking
from content needs explicit end-to-end counter validation. Public slider/ticker
responses also vary by country/device headers and need a cache-key review before
changing cache policy. Do not globally cache personalized reviews/comments.

## Search-result indexing rules

Preserve the current policy for nonempty `search` query values:

- `/mobiles?search=...`: `noindex, follow`, canonical `/mobiles`.
- `/news?search=...`: `noindex, follow`, canonical `/news`.
- `/articles?search=...`: `noindex, follow`, canonical `/articles`.

These are search-result views, not independent editorial landing pages. Keep
the public listings and their existing indexability unchanged. The middleware
redirects three named crawlers from filtered news and article listings to the
unfiltered listing; other crawlers receive the tags above. Empty search values
are treated as unfiltered by metadata. Confirm these rules on deployed page
source after release; live requests during this check returned HTTP 429.
