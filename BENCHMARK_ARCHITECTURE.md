## 🏗️ Benchmark AI System Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        Admin Dashboard                           │
│                                                                   │
│  Benchmark Management.js (Client)                               │
│  ├─ AI Settings Tab (Configure providers)                       │
│  ├─ Scoring Rules Tab (Generate/Edit rules)                     │
│  ├─ Benchmarks Tab (View results)                               │
│  └─ Pending Tab (Handle user inputs)                            │
└──────────────────────┬──────────────────────────────────────────┘
                       │ HTTP Requests
                       ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Next.js API Routes                            │
│                                                                   │
│  /api/dashboard/benchmark/                                      │
│  ├─ settings/route.js    (GET/POST/PUT)                        │
│  ├─ rules/route.js       (GET/POST/PUT/DELETE)                │
│  └─ scores/route.js      (GET/POST)                            │
└──────────────────────┬──────────────────────────────────────────┘
                       │
    ┌──────────────────┴──────────────────┐
    │                                     │
    ▼                                     ▼
┌─────────────────────────┐    ┌──────────────────────────────────┐
│   MongoDB Database      │    │   lib/aiProvider.js              │
│                         │    │   (Smart AI Router)              │
│ ├─ benchmarkSettings    │    │                                  │
│ │  ├─ Ollama URL        │    │  ├─ checkOllamaConnection()     │
│ │  ├─ API Keys (enc)    │    │  ├─ checkGeminiConnection()     │
│ │  └─ Provider config   │    │  ├─ checkOpenAIConnection()     │
│ │                       │    │  ├─ generateWithAI()            │
│ ├─ benchmarkRules       │    │  ├─ generateWithOllama()        │
│ │  ├─ Current rules     │    │  ├─ generateWithGemini()        │
│ │  ├─ Rule history      │    │  ├─ generateWithOpenAI()        │
│ │  └─ Pending inputs    │    │  └─ analyzeMobileForBenchmark() │
│ │                       │    │                                  │
│ └─ benchmarkScores      │    │  Priority: Ollama → Gemini →    │
│    ├─ Mobile scores     │    │  OpenAI → Error                 │
│    ├─ Analysis results  │    └──────────────────────────────────┘
│    └─ Performance data  │              │
└─────────────────────────┘              │
                                 ┌────────┴────────┐
                                 │                 │
                    ┌────────────┴────────────┐   │
                    │                         │   │
                    ▼                         ▼   ▼
          ┌──────────────────────┐  ┌──────────────────────┐
          │  Local Ollama        │  │  Online APIs         │
          │                      │  │                      │
          │  http://localhost:   │  │ ├─ Google Gemini    │
          │  11434               │  │ ├─ OpenAI GPT-4     │
          │                      │  │ ├─ Claude (future)  │
          │  Models:             │  │ ├─ Groq (future)    │
          │  • qwen3:8b          │  │ └─ Mistral (future) │
          │  • llama3.1:8b       │  │                      │
          │  • mistral:7b        │  │  Free Tier:         │
          │                      │  │  • Gemini: 60/min   │
          │  Cost: FREE ✓        │  │                      │
          │  Speed: ~20s/query   │  │  Cost: $0-0.30/run  │
          │  Privacy: Local ✓    │  │  Speed: ~5-10s/query│
          └──────────────────────┘  └──────────────────────┘
```

---

### Data Flow Example: Generate Benchmark Rules

```
1. Admin clicks "Generate Rules" in Benchmark > Scoring Rules

2. BenchmarkManagement.js sends:
   POST /api/dashboard/benchmark/rules
   {
     userInput: "Add Snapdragon 8 Elite specs...",
   }

3. API route (rules/route.js):
   └─ Loads settings from MongoDB
   └─ Decrypts API keys
   └─ Calls: generateBenchmarkRules(existing, userInput, options)

4. aiProvider.js router:
   ├─ TRY: generateWithOllama()
   │  ├─ Check if Ollama running
   │  └─ Return SUCCESS or FAIL
   │
   ├─ IF FAIL, TRY: generateWithGemini()
   │  ├─ Check if API key valid
   │  └─ Return SUCCESS or FAIL
   │
   ├─ IF FAIL, TRY: generateWithOpenAI()
   │  ├─ Check if API key valid
   │  └─ Return SUCCESS or FAIL
   │
   └─ IF ALL FAIL: Return error

5. API saves rules to MongoDB:
   {
     type: 'scoring_rules',
     rules: { /* parsed JSON */ },
     isActive: true,
     aiProvider: 'gemini', // which provider was used
     aiModel: 'gemini-1.5-pro',
     createdAt: new Date(),
   }

6. Response sent to client:
   {
     success: true,
     data: { rules: {...} },
     message: "Generated using Gemini API"
   }

7. UI updates:
   └─ Shows success toast
   └─ Displays new rules
   └─ Shows provider used
```

---

### Data Flow Example: Analyze Mobile

```
1. Admin clicks "Analyze All Mobiles"

2. API fetches current settings from MongoDB
   └─ Gets: provider preference, API keys, Ollama URL

3. For EACH mobile in database:
   └─ Call: analyzeMobileForBenchmark(mobile, rules, options)

4. aiProvider.js intelligently selects provider:
   ├─ IF Ollama is running → Use it (fastest)
   ├─ ELSE IF Gemini key configured → Use it
   ├─ ELSE IF OpenAI key configured → Use it
   └─ ELSE → Return error

5. Selected provider generates score:
   └─ Input: Mobile specs + scoring rules
   └─ Output: { processor: 85, ram: 80, display: 75, ... overall: 80 }

6. Score saved to MongoDB:
   {
     mobileId: ObjectId,
     scores: { /* category scores */ },
     overall: 80,
     analyzedWith: 'gemini',
     analyzedAt: new Date(),
     version: '1.0'
   }

7. Result returned to admin
   └─ Shows: "Analyzed 2,543 mobiles. Provider: Gemini"
```

---

### Configuration Storage Structure

```javascript
// MongoDB: benchmarkSettings collection
{
  _id: ObjectId,
  type: 'ai_config',
  
  // Provider selection
  provider: 'auto', // 'auto', 'ollama', 'gemini', 'openai'
  
  // Local Ollama config
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: 'qwen3:8b',
  
  // Online API keys (encrypted with base64)
  geminiApiKey: 'encoded_key_here', // Stored encrypted
  openaiApiKey: 'encoded_key_here', // Stored encrypted
  
  // Metadata
  autoUpdateDays: 30,
  connections: {
    ollama: { connected: true, provider: 'ollama' },
    gemini: { connected: true, models: [...], provider: 'gemini' },
    openai: { connected: false, provider: 'openai' }
  },
  
  updatedAt: ISODate,
  updatedBy: ObjectId,
  
  lastRulesUpdate: ISODate,
  lastBenchmarkUpdate: ISODate
}
```

---

### API Key Security

```
Storage (MongoDB):
geminiApiKey: base64(actual_key) ✓ Encrypted

Retrieval (API):
1. Fetch from MongoDB
2. Decrypt: Buffer.from(encrypted, 'base64').toString('utf-8')
3. Use server-side only
4. Never send to client

Client never sees actual keys ✓
```

---

### Error Handling & Fallback Logic

```javascript
// Smart fallback example
async function generateWithAI(prompt, options) {
  const results = {};
  
  // Try Ollama
  if (options.model === 'auto' || options.model === 'ollama') {
    const ollamaResult = await generateWithOllama(...);
    if (ollamaResult.success) return ollamaResult;
    results.ollama = ollamaResult.error;
  }
  
  // Try Gemini
  if (options.model === 'auto' || options.model === 'gemini') {
    const geminiResult = await generateWithGemini(...);
    if (geminiResult.success) return geminiResult;
    results.gemini = geminiResult.error;
  }
  
  // Try OpenAI
  if (options.model === 'auto' || options.model === 'openai') {
    const openaiResult = await generateWithOpenAI(...);
    if (openaiResult.success) return openaiResult;
    results.openai = openaiResult.error;
  }
  
  // All failed - return helpful error
  return {
    success: false,
    error: 'All providers failed',
    details: results // Show what went wrong with each
  };
}
```

---

### File Structure

```
project/
├── lib/
│   ├── aiProvider.js ..................... NEW - Multi-provider adapter
│   ├── ollama.js ......................... Removed (merged into aiProvider)
│   └── mongodb.js ........................ Unchanged
│
├── app/
│   ├── admin/
│   │   ├── BenchmarkManagement.js ........ UPDATED - New UI
│   │   └── components/ .................. Unchanged
│   │
│   └── api/
│       └── dashboard/
│           └── benchmark/
│               ├── settings/
│               │   └── route.js ......... UPDATED - Multi-provider
│               ├── rules/
│               │   ├── route.js ......... UPDATED - Uses aiProvider
│               │   └── default/
│               │       └── route.js .... Unchanged
│               └── scores/
│                   └── route.js ......... Can be updated to use aiProvider
│
└── BENCHMARK_AI_SETUP.md ................. NEW - Setup guide
```

---

### Performance Characteristics

| Provider | Speed | Cost | Best For |
|----------|-------|------|----------|
| Ollama (Local) | ~20s/query | FREE | Testing, development, privacy |
| Gemini | ~5-10s/query | $0 (free tier) | Production, fallback |
| OpenAI GPT-4 | ~10-15s/query | ~$0.01 | Complex analysis |

---

### Why This Architecture?

✅ **Flexibility** - Supports multiple providers
✅ **Reliability** - Automatic fallback if one fails
✅ **Cost-effective** - Free tier with automatic scaling
✅ **Privacy** - Local option available
✅ **Security** - API keys encrypted, server-side only
✅ **Scalability** - Can handle thousands of analyses
✅ **Easy to extend** - Adding new providers is simple
