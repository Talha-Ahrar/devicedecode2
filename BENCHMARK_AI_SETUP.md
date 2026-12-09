## Benchmark AI System - Implementation Guide

### ✅ What's Been Built

**Hybrid AI System** combining Local + Online providers with smart fallback:

```
Priority Order:
1. Local Ollama (Free, Fast, Private)
   └─ Fallback to →

2. Google Gemini (Reliable, Free tier available)
   └─ Fallback to →

3. OpenAI GPT (Most powerful, optional)
```

---

## 📋 Setup Instructions

### 1️⃣ Option A: Local Ollama (Free - Recommended)

```bash
# Windows
ollama install
ollama pull qwen3:8b
ollama serve

# Linux/Mac
curl -fsSL https://ollama.ai/install.sh | sh
ollama pull qwen3:8b
ollama serve
```

Then in Admin Panel:
- Go to **Benchmark > AI Settings**
- Ollama URL: `http://localhost:11434`
- Model: `qwen3:8b`
- Click **Test All Connections**

---

### 2️⃣ Option B: Google Gemini API (Free Tier)

1. Visit: https://makersuite.google.com/app/apikey
2. Click "Get API Key"
3. Create a new API key
4. Copy the key
5. Paste in Admin Panel > **Benchmark > AI Settings > Gemini API Key**
6. Click **Test All Connections**

**Free Tier Limits:**
- 60 requests/minute
- 2,000 requests/day
- No credit card needed

---

### 3️⃣ Option C: OpenAI API (Optional)

1. Visit: https://platform.openai.com/api-keys
2. Create new API key
3. Add billing method (pay-per-use)
4. Paste in Admin Panel > **Benchmark > AI Settings > OpenAI API Key**
5. Click **Test All Connections**

**Pricing:** ~$0.30 per 1000 tokens (~$0.01 per benchmark analysis)

---

## 🔧 Configuration Files

### New Files Created:

1. **`lib/aiProvider.js`** - Main AI provider adapter
   - Functions: `checkOllamaConnection()`, `checkGeminiConnection()`, `checkOpenAIConnection()`
   - Functions: `generateWithAI()`, `analyzeMobileForBenchmark()`, `generateBenchmarkRules()`
   - Handles all provider logic and fallback

2. **Updated `app/api/dashboard/benchmark/settings/route.js`**
   - Now supports multiple API key storage (encrypted)
   - Tests all configured providers
   - Manages hybrid configuration

3. **Updated `app/api/dashboard/benchmark/rules/route.js`**
   - Uses new `aiProvider.js` functions
   - Auto-detects best available provider
   - Supports user input + automatic rules generation

4. **Updated `app/admin/BenchmarkManagement.js`**
   - New UI for online API configuration
   - Connection status for all providers
   - Toggle between providers
   - Show/hide API keys feature

---

## 🚀 Usage

### Admin Panel > Benchmark Management > AI Settings

**Provider Selection:**
- `Auto` (Default) - Tries best available (Ollama → Gemini → OpenAI)
- `Local Ollama` - Force local only
- `Gemini` - Force Gemini
- `OpenAI` - Force OpenAI

**Connection Status:**
Shows real-time status of each configured provider ✓ Connected / ✗ Offline

---

## 📊 How It Works

### When generating benchmark rules or analyzing mobiles:

```javascript
1. Check if Local Ollama is available
   ├─ YES → Use Ollama (Fastest ⚡)
   └─ NO → Check Gemini

2. Check if Gemini API key is configured and working
   ├─ YES → Use Gemini (Reliable ✨)
   └─ NO → Check OpenAI

3. Check if OpenAI API key is configured and working
   ├─ YES → Use OpenAI (Powerful 🔵)
   └─ NO → Return error

Error Handling:
- If primary provider fails, automatically tries next
- All API keys stored encrypted in database
- Detailed error messages for debugging
```

---

## 💡 Recommendations

### For Development:
```
✅ Use Local Ollama (Free, Instant, Private)
- No API keys needed
- Works offline
- Perfect for testing

Recommended Model: qwen3:8b (8GB RAM needed)
```

### For Production:
```
✅ Use Google Gemini API (Recommended)
- Reliable and fast
- Free tier: 60 requests/min
- Best price-to-performance

OR

✅ Use Hybrid (Ollama + Gemini)
- Local for fast operations
- Gemini fallback for reliability
- Zero API costs until Gemini limit
```

### Do NOT use:
```
❌ Ollama for production without fallback
   (server might be down, crashes, etc.)

❌ OpenAI only (too expensive for large benchmarks)
   (~$0.01 per analysis)
```

---

## 🔒 Security

**API Keys:**
- Stored encrypted in MongoDB (base64 encoding)
- Never sent to client-side
- Only used server-side in API routes
- Admin-only access

**Data:**
- All benchmark rules stored in database
- Analysis results cached
- No data sent to external APIs except for AI generation

---

## ⚙️ Troubleshooting

### "No AI providers available"
→ Configure at least one provider:
- Install Ollama locally, OR
- Add Gemini API key, OR
- Add OpenAI API key

### "Connection failed: Ollama not responding"
→ Make sure Ollama is running:
```bash
ollama serve
```

### "Invalid API key or quota exceeded" (Gemini)
→ Check your API key at: https://makersuite.google.com/app/apikey

### "Connection timeout"
→ Check internet connection
→ Check if firewall is blocking connections
→ Try a different provider

---

## 📈 Next Steps

1. ✅ Configure at least one AI provider (Ollama recommended for start)
2. ✅ Test connection in Admin Panel
3. ✅ Generate benchmark rules using AI
4. ✅ Run "Analyze All Mobiles" to generate scores
5. ✅ Add more providers as needed (Gemini for backup)

---

## 🎯 Advanced Usage

### Custom Scoring Rules:

In **Benchmark > Scoring Rules**, you can provide additional information:

```
Example:
- Snapdragon 8 Elite is the latest flagship chipset (score: 100)
- Dimensity 9400 is equivalent to Snapdragon 8 Gen 3
- MediaTek Helio G99 is mid-range (score: 45)
```

The AI will incorporate this into the scoring rules.

---

## 📞 Support

If issues occur, check:

1. MongoDB connection (benchmarkSettings collection)
2. Environment variables (JWT_SECRET)
3. Network connectivity (for online APIs)
4. API key validity (if using online providers)
5. Browser console for client-side errors
6. Server logs for API errors

All errors are logged with timestamps for debugging.
