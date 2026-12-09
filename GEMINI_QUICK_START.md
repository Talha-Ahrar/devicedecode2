## ⚡ QUICK START: Using Gemini API

### What You Have

```
API Key:  YOUR_GEMINI_API_KEY
Project:  gen-lang-client-0464711966
Model:    gemini-pro (Recommended)
```

---

### 5-Minute Setup

#### **Step 1: Open Admin Dashboard**
1. Go to: `http://localhost:3000/admin` (or your domain)
2. Navigate to: **Benchmark Management** tab
3. Scroll to: **AI Models** section

#### **Step 2: Add Gemini Model**
1. Click **"Add Online"** button
2. Select **"Google Gemini"** from dropdown
3. Fill in the form:
   - **Model Name:** `My Gemini` (or any name)
   - **API Key:** `YOUR_GEMINI_API_KEY`
   - **Model:** `gemini-pro` ⭐ (Select from dropdown)
   - **Project ID:** `gen-lang-client-0464711966` (Optional)
   - **Description:** `Free tier Gemini for benchmarks` (Optional)

#### **Step 3: Test Connection**
1. Click **"Test Connection"** button
2. Wait 2-3 seconds
3. Should show: **✅ Connected**

#### **Step 4: Set as Default**
1. Click **"Set as Default"** button
2. Model is now active

#### **Step 5: Use for Analysis**
1. Go to **Scoring Rules** tab
2. Click **"Generate Rules"**
3. AI will use your Gemini model!

---

### What Model Should I Use?

| Model | Speed | Quality | Cost | Best For |
|-------|-------|---------|------|----------|
| **gemini-pro** | ⚡⚡⚡ | ⭐⭐⭐⭐ | Free | **Default choice** |
| gemini-1.5-flash | ⚡⚡⚡⚡ | ⭐⭐⭐⭐⭐ | Free | Fast analysis |
| gemini-1.5-pro | ⚡⚡ | ⭐⭐⭐⭐⭐⭐ | Free | Complex queries |

**Recommendation: Start with `gemini-pro` ⭐**

---

### ✅ Verification Checklist

- [ ] Opened Admin Dashboard
- [ ] Navigated to AI Models section
- [ ] Clicked "Add Online"
- [ ] Entered API Key
- [ ] Selected Model: `gemini-pro`
- [ ] Tested Connection (✅ Connected)
- [ ] Set as Default
- [ ] Generated test rules
- [ ] Confirmed it works!

---

### 🎯 Common Issues & Fixes

**Issue:** "Model not found for API version v1beta"
- **Fix:** Use `gemini-pro` NOT `gemini-1.5-pro`

**Issue:** "Connection failed"
- **Fix:** Check API key spelling, ensure internet connected

**Issue:** "Quota exceeded"
- **Fix:** You've used free tier limit (2000 req/day), try tomorrow OR add another model

**Issue:** Model doesn't appear after saving
- **Fix:** Refresh page (Ctrl+R), then try again

---

### 🚀 Next Steps

1. **Use for Benchmarks:**
   - Benchmark Management → Scoring Rules
   - Click "Generate Rules"

2. **Analyze Mobiles:**
   - Go to Benchmarks tab
   - Click "Analyze All Mobiles"

3. **Add Backup Model:**
   - Add Ollama (local) OR OpenAI for reliability

4. **Monitor Usage:**
   - Check API status periodically
   - Add new models if needed

---

### 📞 Need Help?

**Check these files for more details:**
- `AI_MODEL_MANAGEMENT.md` - Complete guide
- `BENCHMARK_AI_SETUP.md` - Setup options
- `BENCHMARK_ARCHITECTURE.md` - How it works

---

### ⚠️ Important Notes

1. **Free Tier Limits:**
   - 60 requests per minute
   - 2,000 requests per day
   - Resets daily at UTC midnight

2. **Security:**
   - API key is encrypted in database
   - Never visible to frontend
   - Only admins can manage

3. **Switching Models:**
   - Can add multiple models
   - Switch default anytime
   - Auto-fallback if one fails

---

### 🎉 Ready?

Your Gemini API is now connected!

**Try generating benchmark rules:** 
1. Benchmark → Scoring Rules
2. Click "Generate Rules"
3. Watch the magic happen! ✨

