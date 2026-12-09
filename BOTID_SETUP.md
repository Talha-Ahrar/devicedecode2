# BotID Integration Guide

🤖 **Vercel BotID** has been successfully implemented in the device-decode project. This guide explains how to use and extend BotID protection.

## What is BotID?

BotID is Vercel's bot protection service that:
- ✅ Blocks automated bots and scrapers
- ✅ Protects sensitive endpoints from abuse
- ✅ Prevents brute force attacks on login/forms
- ✅ Allows real users through seamlessly
- ✅ Provides server-side verification

## Files Added/Modified

### 1. **next.config.ts** (MODIFIED)
- Added `withBotId` wrapper to enable BotID configuration
- Import: `import { withBotId } from 'botid/next/config';`
- Wraps the default export: `export default withBotId(nextConfig);`

### 2. **instrumentation-client.ts** (NEW)
- Configures client-side BotID protection
- Defines which routes require bot protection
- Uses `initBotId()` to initialize monitoring
- **Location:** Root of project

### 3. **app/api/contact-protected/route.ts** (NEW)
- Example protected endpoint for form submissions
- Uses `checkBotId()` to verify requests
- Returns 403 for bot traffic, processes legitimate requests
- **Usage:** POST requests to `/api/contact-protected`

### 4. **app/api/auth/login-protected/route.ts** (NEW)
- Example protected login endpoint
- Prevents brute force attacks
- Returns 403 for bot traffic
- **Usage:** POST requests to `/api/auth/login-protected`

## How to Use BotID in Your Project

### Step 1: Add Protected Routes

1. Open `instrumentation-client.ts`
2. Add new routes to the `protect` array:
```typescript
{
  path: '/api/your-endpoint',
  method: 'POST', // or 'GET', 'DELETE', 'PUT'
}
```

### Step 2: Add Server-Side Verification

In your API route, add BotID check:

```typescript
import { checkBotId } from 'botid/server';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  // ✅ Add this check
  const verification = await checkBotId();

  if (verification.isBot) {
    return NextResponse.json(
      { error: 'Access denied' },
      { status: 403 }
    );
  }

  // Your business logic here
  const body = await request.json();
  // ... process request ...

  return NextResponse.json({ success: true });
}
```

### Step 3: Client-Side Usage

Make fetch requests from your page to protected endpoints:

```typescript
// This will automatically include BotID headers
const response = await fetch('/api/contact-protected', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name, email, message }),
});

if (!response.ok) {
  if (response.status === 403) {
    console.error('Bot detection blocked this request');
  }
}
```

## Protected Endpoints Summary

Currently protected routes in `instrumentation-client.ts`:

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/auth/login` | POST | Login protection |
| `/api/auth/register` | POST | Registration protection |
| `/api/auth/reset-password` | POST | Password reset protection |
| `/api/user/*` | POST | User operations |
| `/api/checkout` | POST | Checkout protection |
| `/api/form-submission` | POST | Form submission protection |
| `/api/contact` | POST | Contact form protection |
| `/api/newsletter/subscribe` | POST | Newsletter signup protection |
| `/api/admin/*` | POST/DELETE/PUT | Admin operations |
| `/api/dashboard/*` | POST | Dashboard operations |
| `/api/submit-device` | POST | Device submission protection |
| `/api/submit-product` | POST | Product submission protection |

## Adding More Protected Routes

### Example: Protect a New API Endpoint

1. **In `instrumentation-client.ts`**, add:
```typescript
{
  path: '/api/my-new-endpoint',
  method: 'POST',
}
```

2. **In your API route** (`app/api/my-new-endpoint/route.ts`):
```typescript
import { checkBotId } from 'botid/server';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const verification = await checkBotId();

  if (verification.isBot) {
    return NextResponse.json(
      { error: 'Access denied' },
      { status: 403 }
    );
  }

  // Your logic here
  return NextResponse.json({ success: true });
}
```

3. **From your frontend**, make a POST request:
```typescript
const response = await fetch('/api/my-new-endpoint', {
  method: 'POST',
  body: JSON.stringify(data),
  headers: { 'Content-Type': 'application/json' },
});
```

## Local Development

⚠️ **Important:** Local development always returns `isBot: false` by default, so you can test without hitting rate limits.

For testing with `curl` or direct navigation in production:
- BotID will block requests since no JavaScript challenge was completed
- Always test through a page/browser for accurate results

## Production Setup

### Enable BotID Deep Analysis (Recommended)

1. Go to [Vercel Dashboard](/dashboard)
2. Select your Project
3. Click **Firewall** tab
4. Click **Rules**
5. Enable **Vercel BotID Deep Analysis**

This provides enhanced bot detection capabilities.

## Troubleshooting

### Issue: `checkBotId()` Returns Error

**Solution:** Make sure:
- ✅ Route is defined in `instrumentation-client.ts`
- ✅ Using `initBotId()` in `instrumentation-client.ts` 
- ✅ Using `checkBotId()` in server-side code only
- ✅ Request is coming from a browser with JavaScript enabled

### Issue: All Requests Blocked in Production

**Solution:**
- ✅ Verify route is in `instrumentation-client.ts` protection list
- ✅ Test through actual browser navigation, not curl/tools
- ✅ Check Vercel logs for detailed verification results

### Issue: BotID Not Working Locally

**Solution:**
- Local dev always returns `isBot: false` by default
- This is expected behavior for development
- Uncomment `developmentOptions` in `initBotId()` for testing if needed

## Security Best Practices

1. ✅ Always use both client-side (`instrumentation-client.ts`) and server-side (`checkBotId()`) protection
2. ✅ Log all bot detection events for monitoring
3. ✅ Return consistent error messages to avoid leaking security info
4. ✅ Protect all sensitive endpoints (auth, checkout, form submission)
5. ✅ Regularly review protected routes and remove outdated ones

## References

- [BotID Documentation](https://vercel.com/docs/botid/get-started)
- [Vercel Dashboard](https://vercel.com/dashboard)
- [BotID vs Cloudflare Turnstile](https://vercel.com/docs/botid)

## Package Information

- **Package:** `botid` (installed via npm)
- **Integration:** Next.js 15.3+ compatible
- **Deployment:** Vercel-only service

---

**Last Updated:** 2026-08-29
**Setup By:** GitHub Copilot
**Status:** ✅ Active and Protecting
