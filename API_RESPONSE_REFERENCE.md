# API Response Reference

## Rule Generation Endpoint
**POST** `/api/dashboard/benchmark/rules`

### Request
```json
{
  "userInput": "Optional custom information about new models",
  "ollamaUrl": "http://localhost:11434",
  "model": "optional-model-override"
}
```

### Success Response
```json
{
  "success": true,
  "data": {
    "rules": {
      "chipset": { /* scoring rules */ },
      "ram": { /* scoring rules */ },
      "storage": { /* scoring rules */ },
      /* ... other rules ... */
    },
    "ruleId": "507f1f77bcf86cd799439011"
  },
  "usedModel": {
    "name": "Gemini 2.5 Pro",
    "type": "gemini",
    "modelName": "gemini-2.5-pro"
  },
  "message": "Rules generated successfully using: Gemini 2.5 Pro (gemini-2.5-pro)"
}
```

### Error Response
```json
{
  "success": false,
  "error": "No connected AI models found. Please add and connect at least one AI model in the AI Models tab."
}
```

---

## AI Models Endpoint
**GET** `/api/dashboard/benchmark/models`

### Response
```json
{
  "success": true,
  "data": {
    "models": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "name": "Gemini 2.5 Pro",
        "type": "gemini",
        "modelName": "gemini-2.5-pro",
        "connectionStatus": true,
        "isDefault": true,
        "createdAt": "2024-01-20T10:00:00Z",
        "updatedAt": "2024-01-20T10:00:00Z"
      },
      {
        "_id": "507f1f77bcf86cd799439012",
        "name": "Ollama Qwen",
        "type": "ollama",
        "modelName": "qwen3:8b",
        "baseUrl": "http://localhost:11434",
        "connectionStatus": false,
        "isDefault": false,
        "createdAt": "2024-01-20T09:00:00Z",
        "updatedAt": "2024-01-20T09:00:00Z"
      }
    ]
  }
}
```

---

## Add Model Endpoint
**POST** `/api/dashboard/benchmark/models`

### Request
```json
{
  "name": "Gemini 2.5 Pro",
  "type": "gemini",
  "modelName": "gemini-2.5-pro",
  "apiKey": "your-gemini-api-key",
  "description": "Latest Gemini model"
}
```

### Success Response
```json
{
  "success": true,
  "message": "Model added and tested successfully",
  "connectionStatus": true,
  "data": {
    "model": { /* model object */ }
  }
}
```

---

## Test Connection Endpoint
**PUT** `/api/dashboard/benchmark/models`

### Request
```json
{
  "id": "507f1f77bcf86cd799439011",
  "action": "testConnection"
}
```

### Response
```json
{
  "success": true,
  "message": "Connection successful",
  "connectionStatus": true,
  "connectionDetails": "Gemini API responded successfully"
}
```

---

## Set Default Model Endpoint
**PUT** `/api/dashboard/benchmark/models`

### Request
```json
{
  "id": "507f1f77bcf86cd799439011",
  "action": "setDefault"
}
```

### Response
```json
{
  "success": true,
  "message": "Default model set successfully"
}
```

---

## Delete Model Endpoint
**DELETE** `/api/dashboard/benchmark/models`

### Request
```json
{
  "id": "507f1f77bcf86cd799439011"
}
```

### Response
```json
{
  "success": true,
  "message": "Model deleted successfully"
}
```

---

## UI State Tracking

### Current Model State
```javascript
const [currentModel, setCurrentModel] = useState(null);

// Sets to:
{
  name: "Gemini 2.5 Pro",
  type: "gemini",
  modelName: "gemini-2.5-pro"
}
```

### When Updated
- On component mount (via loadAiModels)
- After setting default model (via setDefaultModel → loadAiModels)
- After generating rules (from API response usedModel)
- After adding new model (via saveAiModel → loadAiModels)

---

## Toast Notifications

### Successful Rule Generation
```
✅ Rules generated using: Gemini 2.5 Pro (gemini-2.5-pro)
Icon: 🤖
Duration: 4 seconds
```

### Connection Status
```
✅ Connection successful
❌ Failed to connect
⚠️ Rules loaded (using defaults)
```

---

## Database Collections

### aiModels Collection
```javascript
{
  "_id": ObjectId,
  "name": String,              // Display name
  "type": String,              // "ollama" | "gemini" | "openai"
  "modelName": String,         // Model identifier
  "connectionStatus": Boolean, // Is connected
  "isDefault": Boolean,        // Is default model
  "apiKey": String,            // Encrypted (online only)
  "baseUrl": String,           // Base URL (Ollama only)
  "projectId": String,         // Project ID (some providers)
  "description": String,       // User notes
  "createdAt": Date,
  "updatedAt": Date
}
```

### benchmarkRules Collection
```javascript
{
  "_id": ObjectId,
  "rules": Object,             // All scoring rules
  "aiProvider": String,        // "ollama" | "gemini" | "openai"
  "aiModelName": String,       // Display name
  "aiModelUsed": String,       // Model identifier
  "createdAt": Date,
  "updatedAt": Date
}
```

---

## Available Gemini Models

```
✅ gemini-3-flash-preview      (Fast, efficient - new)
✅ gemini-3-pro-preview        (More powerful - new)
✅ gemini-2.5-pro              (Balanced - recommended default)
✅ gemini-1.5-pro              (Older version)
✅ gemini-1.5-flash            (Older fast version)
```

Get API key: https://aistudio.google.com/apikey
