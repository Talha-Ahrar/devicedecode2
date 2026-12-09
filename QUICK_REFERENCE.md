# ⚡ Quick Reference Card

## 🎯 30-Second Setup

```
1. Admin → AI Models → Add Model
2. Name: "Gemini 2.5 Pro"
3. Type: Gemini
4. Model: gemini-2.5-pro
5. API Key: [paste from AI Studio]
6. Test → Success ✅
7. Click ⭐ (set default)
8. Save
```

Done! Your model is ready.

---

## 📍 Where to Find Everything

| What | Where |
|------|-------|
| Add models | Admin → AI Models tab |
| Test connection | Each model → [Test] button |
| Set default | Each model → ⭐ icon |
| Delete model | Each model → 🗑️ icon |
| Current model display | Scoring Rules tab (purple banner) |
| Generate rules | Scoring Rules tab → [Generate with AI] |
| Success message | Toast notification + purple banner |
| Model list | AI Models tab → Shows all models |

---

## 🤖 Supported Models

### Gemini (Google - Free tier available)
```
✅ gemini-3-flash-preview (NEW - fastest)
✅ gemini-3-pro-preview (NEW - powerful)
✅ gemini-2.5-pro (RECOMMENDED - balanced)
✅ gemini-1.5-pro (older)
✅ gemini-1.5-flash (older fast)
```
**Get API key:** https://aistudio.google.com/apikey

### Ollama (Local - Free, runs on your PC)
```
✅ qwen3:8b (recommended)
✅ llama3.1:8b
✅ mistral:7b
```
**Setup:** Download Ollama from ollama.ai

### OpenAI (Paid)
```
✅ gpt-4
✅ gpt-3.5-turbo
```
**Get API key:** https://platform.openai.com

---

## 🎨 Visual Layout

```
┌─ Scoring Rules Tab ──────────────────────┐
│                                          │
│ 🤖 Current Model for Rules Generation    │
│    Gemini 2.5 Pro • gemini-2.5-pro      │
│                                          │
│ [Additional Info textarea...]            │
│                                          │
│ [🤖 Generate with AI] [📥 Use Defaults] │
│                                          │
│ Toast (on success):                      │
│ ✅ Rules generated using: Gemini 2.5... │
│                                          │
└──────────────────────────────────────────┘
```

---

## ✅ What Each Part Does

### Purple Banner
- **Shows:** Current model name and version
- **Updates:** After generating rules
- **Purpose:** Visual confirmation of active model

### Test Connection Button
- **Does:** Verifies model is accessible
- **Shows:** ✅ Connected or ❌ Failed
- **Use:** Before setting as default

### Star Icon (⭐)
- **Makes:** That model the default
- **Auto-uses:** Default for rule generation
- **Shows:** Which is default (filled star)

### Generate with AI
- **Uses:** Current default model
- **Shows:** Progress while generating
- **Returns:** Rules + model info

### Toast Notification
- **Says:** "✅ Rules generated using: [Model]"
- **Duration:** 4 seconds
- **Icon:** 🤖

---

## 🔄 How It Works (Simple Version)

```
1. Add model → Test → Make default
2. Click "Generate with AI"
3. System uses default model
4. Shows: "✅ Generated using: [Model]"
5. Purple banner shows current model
6. Rules saved with model info
7. Next: Use rules for scoring mobiles
```

---

## 🆘 Quick Fixes

| Problem | Fix |
|---------|-----|
| Model not found | Use: gemini-2.5-pro, gemini-3-flash-preview, or gemini-3-pro-preview |
| Connection fails | Check API key (copy exactly) |
| Nothing happens | Refresh page, add model again |
| Wrong model used | Click ⭐ on preferred model |
| No toast showing | Check browser notifications enabled |

---

## 💾 What Gets Saved

### In Database:
```
✅ Model name (your custom name)
✅ Model version (official ID)
✅ Connection status (connected or not)
✅ API keys (encrypted)
✅ Which model generated each rule
✅ When rules were generated
```

### Display Shows:
```
✅ Purple banner with model info
✅ Toast notification
✅ Model list with status icons
✅ Benchmark results with scores
```

---

## 📊 Model Selection Logic

```
User clicks: [Generate with AI]
       ↓
System checks: Is there a default model?
       ├─ YES → Use it
       └─ NO → Use first connected model
       ↓
Show: "✅ Generated using: [Model Name]"
       ↓
Save: Model info to database
```

---

## 🎯 Most Important: Model Names

### Use EXACTLY these Gemini models:
```
gemini-3-flash-preview  ← Use this
gemini-3-pro-preview    ← Or this
gemini-2.5-pro          ← Or this (recommended)
gemini-1.5-pro          ← Or this
gemini-1.5-flash        ← Or this

DO NOT USE:
❌ gemini-pro (old)
❌ gemini-1.5-pro-latest (wrong format)
❌ gpt-4 (that's OpenAI, not Gemini)
```

---

## 🚀 Next Steps After Setup

```
1. ✅ Add model (you just did this)
2. Generate Scoring Rules (click button)
3. See purple banner + toast
4. Click "Analyze All Mobiles"
5. Wait for scoring to complete
6. View benchmarks with scores
```

---

## 📞 Common Questions

**Q: Do I need API key for Ollama?**
A: No, Ollama runs locally on your PC.

**Q: Can I use multiple models at once?**
A: Yes, add multiple models, set one as default.

**Q: What if primary model fails?**
A: System automatically tries other models.

**Q: Where do I get Gemini API key?**
A: https://aistudio.google.com/apikey (Free!)

**Q: Can I change model after generating rules?**
A: Yes, set different model as default, regenerate.

**Q: How long does rule generation take?**
A: 30-120 seconds (depends on model).

**Q: Where's the model info stored?**
A: Purple banner shows it + toast notification + database.

---

## ✨ You're All Set!

Everything is ready. Just:
1. Go to **Admin → AI Models**
2. Click **Add Model**
3. Fill in the details
4. Set as **default (⭐)**
5. Go to **Scoring Rules**
6. Click **Generate with AI**
7. See the purple banner! 🎉

**That's it!**

---

## 📁 Related Documentation

- [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) - Full overview
- [SETUP_AND_TEST_GUIDE.md](SETUP_AND_TEST_GUIDE.md) - Detailed setup
- [WORKFLOW_DIAGRAM.md](WORKFLOW_DIAGRAM.md) - Complete flow
- [API_RESPONSE_REFERENCE.md](API_RESPONSE_REFERENCE.md) - API details
- [LATEST_MODEL_DISPLAY.md](LATEST_MODEL_DISPLAY.md) - Feature guide

**Quick Start:** Read this card, then SETUP_AND_TEST_GUIDE.md
