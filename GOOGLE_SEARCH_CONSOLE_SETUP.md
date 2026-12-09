# Google Search Console Integration Guide

## How to Use the Keyword Tracker with Google Search Console API

### Step 1: Set Up Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/apis/library/webmasters.googleapis.com)
2. Create a new project or select your existing project
3. Search for "Google Search Console API" and click **Enable**

### Step 2: Create OAuth 2.0 Credentials

1. Go to [Credentials Page](https://console.cloud.google.com/apis/credentials)
2. Click **Create Credentials** → **OAuth 2.0 Client ID**
3. Choose **Web Application**
4. Add authorized redirect URIs:
   - `https://developers.google.com/oauthplayground` **(Required for OAuth Playground)**
   - `http://localhost:3000/api/auth/callback/google` (development)
   - `https://devicedecode.com/api/auth/callback/google` (production)
5. Click **Create** and copy your **Client ID** and **Client Secret**

> **Important:** You must add `https://developers.google.com/oauthplayground` to use OAuth Playground for testing!

### Step 3: Get Your Access Token

**Option A: Using Google OAuth Playground** (Easiest for Testing)

1. Go to [OAuth 2.0 Playground](https://developers.google.com/oauthplayground)
2. Click settings icon (⚙️) → Check "Use your own OAuth credentials" → Enter your Client ID & Secret
3. On the left side (Step 1):
   - Find and expand **Google Search Console API v1** (or just "Search Console API")
   - Check the scope: `https://www.googleapis.com/auth/webmasters.readonly`
   - Click **Authorize APIs** and sign in with your Google account
   - ✅ You should be redirected back with an **authorization code** (this is NOT the access token)
4. On the right side (Step 2):
   - You'll see a field labeled "Authorization code" with a value like `4/0ASc3gC...`
   - Click the blue **"Exchange authorization code for tokens"** button
   - Wait for the API call to complete
   - You'll now see TWO tokens:
     - **Access token**: Starts with `ya29...` (use this for API calls - expires in 1 hour)
     - **Refresh token**: Starts with `1//...` (save this to get new access tokens **automatically!**)
5. Copy the **Access Token** (the one starting with `ya29...`)
6. **Important:** Access token expires in 1 hour. But you have a **Refresh token** that never expires!

> **Automation Tip:** You only need to do OAuth Playground ONCE! After that, use the "Auto Refresh Token" button in Keyword Tracker to automatically get new access tokens without going back to OAuth Playground.

> **Technical Note:** Even though you select v1 in OAuth Playground, the API uses v3 endpoints internally for searchAnalytics. This is normal and will work correctly.

### Step 3.5: Automated Token Refresh (No More Manual Work!)

**Your refresh token is already set in the Keyword Tracker component!**

Instead of manually getting a new access token every hour:

1. **Click "Auto Refresh Token"** button (purple button)
2. The system automatically:
   - Sends your refresh token to Google
   - Gets a new access token (valid for 59 minutes)
   - Updates the countdown timer
3. **Token Expiry Countdown**: Shows "Token expires in: 58:32"
4. When it gets low (< 5 min), you'll see a warning
5. Click "Auto Refresh Token" again when needed

**How it works:**
```
Refresh Token (1//... stored in component)
    ↓
[Auto Refresh API] /api/admin/keywords/refresh-token
    ↓
New Access Token (ya29..., valid 59 minutes)
```

**You never need to go back to OAuth Playground again!** Just click the button.

**Option B: Using Your Application**

Add this endpoint to handle Google OAuth flow in your Next.js app (optional advanced setup).

### Step 4: Use the Keyword Tracker

1. Go to **Admin Dashboard** → Settings → **🎯 Keyword Tracker**
2. Paste your access token in the text field
3. Click **Fetch Data** button
4. The system will fetch:
   - All keywords from last 90 days
   - Clicks, impressions, CTR, position for each keyword
   - Automatic status assignment (excellent, good, needs improvement, etc.)

### Step 5: Mark Keywords as Updated

After you've optimized content for specific keywords:

1. **Select keywords** using the checkboxes
   - ☑️ Individual keywords
   - Or use the header checkbox to select all
2. Click **Mark X as Updated** button
3. Selected keywords will be marked with a **✓ Updated** badge
4. This tracks which keywords you've worked on

### Features Explained

#### Keyword Status Categories

| Status | Meaning | What to Do |
|--------|---------|-----------|
| **Excellent** | High CTR & ranking | Monitor & maintain |
| **Good** | Decent performance | Keep tracking |
| **High Impression Low CTR** | 100+ views, <5% CTR | Improve meta title/description |
| **Missing Content** | 0 clicks but showing | Create dedicated content page |
| **Needs Improvement** | Position > 20 | Add relevant content & backlinks |

#### Recommendations

The system automatically suggests actions:
- 📝 **Improve meta title/description** - For high impression, low CTR keywords
- 🎯 **Create dedicated content** - For zero-click keywords with impressions
- ⬆️ **Optimize content** - For poorly ranking keywords
- ✨ **Keep going** - For excellent performers

### API Endpoints

#### Fetch from Google Search Console
```bash
POST /api/admin/keywords/fetch-gsc
Content-Type: application/json

{
  "accessToken": "ya29.xxxxx",
  "siteUrl": "https://www.devicedecode.com/"
}
```

Response:
```json
{
  "success": true,
  "keywords": [
    {
      "query": "android 17 leaks",
      "clicks": 9,
      "impressions": 276,
      "ctr": "3.3",
      "position": "2.5",
      "status": "good"
    }
  ]
}
```

#### Mark Keywords as Updated
```bash
POST /api/admin/keywords/mark-updated
Content-Type: application/json

{
  "keywords": ["android 17", "iphone 16", "samsung galaxy"]
}
```

Response:
```json
{
  "success": true,
  "updated": 2,
  "created": 1
}
```

#### Get Marked Keywords
```bash
GET /api/admin/keywords/mark-updated
```

### Best Practices

1. **Fetch Weekly** - Update your data regularly to track changes
2. **Prioritize Quick Wins** - Focus on high-impression, low-CTR keywords first
3. **Create Content** - For keywords with 0 clicks but 50+ impressions
4. **Monitor Rankings** - Track position improvements over time
5. **Mark Progress** - Always mark keywords as updated once you optimize them

### Troubleshooting

**❌ "Access token required" error**
- Paste your access token in the input field
- Make sure it's not expired (tokens expire in 1 hour)
- Get a fresh token from OAuth Playground

**❌ "GSC API error"**
- Check if Google Search Console API is enabled in Cloud Console
- Verify your site is verified in Google Search Console
- Make sure the siteUrl matches your actual site

**❌ "Failed to mark keywords"**
- Check MongoDB connection in `.env`
- Ensure you have write permissions to the database

### Database Storage

Marked keywords are stored in MongoDB in the `keyword_tracking` collection:

```javascript
{
  "_id": ObjectId,
  "query": "android 17",
  "markedUpdated": true,
  "updatedAt": ISODate("2026-01-30T..."),
  "createdAt": ISODate("2026-01-30T...")
}
```

This allows you to track which keywords you've optimized over time.
