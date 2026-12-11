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
