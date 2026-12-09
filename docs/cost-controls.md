# Hosting cost controls

## Deployment changes

- Fluid compute is enabled in `vercel.json` for deployments of this branch. It
  bills active CPU separately from provisioned memory and can share an instance
  between concurrent requests. Savings must be measured, not assumed.
- Retain the previous project default of 15 seconds with `app/**/*` maxDuration.
  Do not silently adopt Fluid's much longer default request lifetime.
- Country lookup is shared between the homepage slider and location component,
  cached only within a browser session, and retried after failures. Never share
  visitor country or authentication responses in a public CDN cache.
- Public article/news/gadget filters no longer enter admin authentication.
  Existing admin JWT verification and crawler listing normalization remain.

## Before merging

Verify the preview deployment is READY and uses Fluid compute. Check public
listing search/category filters, admin login/authorization, regional promotions,
mobile detail, articles, comparisons, reviews, publishing and image updates.
Keep Google Analytics, SEO metadata, authentication and database writes enabled.

Local regression checks:

```sh
node --experimental-vm-modules --test tests/cost-safeguards.test.cjs
npx eslint middleware.js lib/visitorCountry.js components/ClientLocation.js components/HeroSlider.js
npm run build
```

The sandbox build cannot fetch Google Fonts; use the Git-triggered Vercel build
for full build validation. Do not remove the font or weaken checks for this.

## Spending controls

The Pro subscription is not an unlimited infrastructure plan. Usage credit is
shared by the team, not reserved for this project. Compare gross usage with the
remaining credit before interpreting it as an extra invoice charge.

Spend Management alerts do not stop usage. Automatic pausing requires a separate
explicit decision: it makes production websites and APIs unavailable. Its checks
are periodic, so even automatic pausing cannot promise an exact dollar ceiling.
The CLI's minimum on-demand budget is $1; an alert-only budget is not a $20 total
bill guarantee. Marketplace integrations and separate add-ons need their own
billing review.

After deployment, compare daily Function Duration / Fluid CPU / Fluid Memory,
invocations, origin transfer, ISR writes and image transformations. Preserve bot
protection unless traffic evidence supports a narrower alternative. A broad
rate-limit rule itself has metered request usage; do not remove it merely to save
its small cost and expose more expensive origin work.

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
