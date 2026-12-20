This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

For self-hosted deployments, set the server-only `INTERNAL_API_URL` to the
running app's loopback URL (for example `http://127.0.0.1:3001`). Server-rendered
content fetches use it instead of the public domain; leave `NEXT_PUBLIC_SITE_URL`
set to the public HTTPS domain for canonical URLs and sitemaps.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

## Self-hosted deployment

The server checks GitHub `main` for updates, builds a release, and activates it
after a successful build. The application environment stays on the server and
must not be committed. BotID protection and Vercel analytics are not enabled;
Google Analytics and Microsoft Clarity remain configured.

The contact form requires Google reCAPTCHA v3. Set
`NEXT_PUBLIC_RECAPTCHA_SITE_KEY` to the public site key before building and
`RECAPTCHA_SECRET_KEY` to its matching secret on the server. Register
`devicedecode.com` with Google; add `localhost` for local testing. The contact
API requires action `contact`, a score of at least 0.5, and a matching hostname.
Missing or failed verification blocks submission, including offline retries.

Admin and user login attempts are limited separately per account. After five
unsuccessful attempts, further attempts are blocked for 15 minutes. A successful
login clears the counter. MongoDB stores the counters in `login_attempt_limits`
and removes expired entries using a TTL index; the application's database user
must be allowed to create that index. If the database is unavailable, login
fails closed. This account-based limit does not replace network-level rate
limiting against attacks across many accounts.

### Admin email campaigns

Only active accounts with the `admin` role can access Email Campaigns. Configure
server-only `EMAIL_HOST` and `EMAIL_PORT` for the existing SMTP server and set
`EMAIL_CREDENTIALS_KEY` to a separate, persistent, base64-encoded random
32-byte key (for example, generate one with
`node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`).
Keep the key out of source control and use the same key on every app instance.
Losing or changing it makes saved passwords unreadable; save the password again
after a key change. SMTP uses TLS, with implicit TLS on port 465 and STARTTLS on
other ports. Same-origin checks use the request `Host` or the configured
`NEXT_PUBLIC_SITE_URL` origin when a reverse proxy forwards an internal host.
The MongoDB user must also be able to create campaign delivery indexes.

In the admin menu, save the sender email and password, download the Excel format,
and upload the first sheet. Columns are Email, Company Name, Website, and
Category; multiple categories may be comma-separated, and a default category
can also be applied to an upload. Up to 2,000 rows can be imported at a time.
Emails are deduplicated case-insensitively; an Excel import skips existing
addresses without changing them and selects only newly added contacts. The
selected-only filter displays that selection; turn it off to browse all contacts
and optionally select previously accepted addresses. The contact list shows
SMTP acceptance and unconfirmed counts across campaigns, not inbox delivery.
Filter email history for contacts with no recorded attempts, exactly one or at
least two SMTP acceptances, or unconfirmed attempts. Filters apply across all
matching contacts before the 1,000-result display limit and can be combined with
search and category. Select only visible replaces the previous selection; use
selected contacts when creating a campaign. The no-attempts filter excludes
unconfirmed attempts, but cannot account for external sends or deleted records.
Use View history on a contact to inspect the latest 100 recorded attempts,
including the personalized subject and message saved with each campaign. A
missing snapshot is reported as unavailable; records removed by an explicit
uncertain-delivery retry cannot be reconstructed.
Contacts can also be added manually or edited. Editing replaces company,
website, and categories for future campaigns; add a new contact to correct an
email address. Existing campaign snapshots and delivery history stay unchanged.

Save named plain-text templates with `{{companyName}}`, `{{website}}`, and
`{{email}}` placeholders. Search contacts and categories and optionally select
recipients, then create a campaign and review it before selecting Send pending.
Selected contacts can span categories; to send to everyone in a category, choose
that option explicitly. A campaign can contain up to 1,000 recipients. Keep the
page open while sending; pause or reopen the campaign to continue. Sends are
paced by at least 10 seconds, with a shared MongoDB-backed limit across campaigns
and app instances. Add selected contacts,
or contacts newly added since campaign creation, without resetting previous
delivery records. Create a new campaign with selected recipients for an
intentional resend. Each campaign records a single attempt per email, even across
concurrent requests. "Sent" means accepted by SMTP, not necessarily delivered.
Slowing the send rate does not prevent invalid-address bounces or guarantee
delivery; inspect bounce messages from the mail provider.
If an outcome is uncertain, it is not automatically retried. After verifying
with the mail server that an uncertain message was not sent, an admin can
explicitly mark that recipient pending for retry. An in-progress record cannot
be retried from the interface.
