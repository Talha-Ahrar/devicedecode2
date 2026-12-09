// lib/aiProvider.js - Multi-AI Provider Support (Local Ollama + Online APIs)

const DEFAULT_OLLAMA_URL = 'http://localhost:11434';

/**
 * Check Ollama connection
 */
export async function checkOllamaConnection(ollamaUrl = DEFAULT_OLLAMA_URL) {
  try {
    const response = await fetch(`${ollamaUrl}/api/tags`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      timeout: 5000
    });

    if (response.ok) {
      const data = await response.json();
      return {
        connected: true,
        models: data.models || [],
        url: ollamaUrl,
        provider: 'ollama'
      };
    }
    return { connected: false, error: 'Ollama not responding', provider: 'ollama' };
  } catch (error) {
    return { connected: false, error: error.message, provider: 'ollama' };
  }
}

/**
 * Check Google Gemini API
 * Supports both API key and Project ID
 */
export async function checkGeminiConnection(apiKey, projectId = null) {
  if (!apiKey) {
    return { connected: false, error: 'No API key provided', provider: 'gemini' };
  }

  try {
    // Try to list models to verify API key works
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`,
      { method: 'GET' }
    );

    if (response.ok) {
      const data = await response.json();
      // Filter to only generation-capable models
      const models = data.models
        ?.filter(m => m.supportedGenerationMethods?.includes('generateContent'))
        ?.map(m => m.name.split('/').pop()) || ['gemini-1.5-pro', 'gemini-1.5-flash'];
      return {
        connected: true,
        models,
        projectId,
        provider: 'gemini',
        quotaInfo: 'Free tier: 15 RPM, 1500 RPD, 32K TPM'
      };
    }

    const statusCode = response.status;
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.error?.message || '';

    // Provide specific error messages
    if (statusCode === 400 || statusCode === 401) {
      return {
        connected: false,
        error: 'Invalid API key. Get a free key at https://makersuite.google.com/app/apikey',
        provider: 'gemini'
      };
    }

    if (statusCode === 429 || errorMessage.includes('quota')) {
      return {
        connected: false,
        error: 'API quota exceeded. Wait a few minutes or check quota at Google Cloud Console.',
        provider: 'gemini',
        isQuotaError: true
      };
    }

    return {
      connected: false,
      error: errorMessage || `Connection failed (${statusCode})`,
      provider: 'gemini'
    };
  } catch (error) {
    return { connected: false, error: error.message, provider: 'gemini' };
  }
}

/**
 * Check OpenAI API (for future use)
 */
export async function checkOpenAIConnection(apiKey) {
  if (!apiKey) {
    return { connected: false, error: 'No API key provided', provider: 'openai' };
  }

  try {
    const response = await fetch('https://api.openai.com/v1/models', {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${apiKey}` },
      timeout: 5000
    });

    if (response.ok) {
      return { connected: true, models: ['gpt-4', 'gpt-3.5-turbo'], provider: 'openai' };
    }
    return { connected: false, error: 'Invalid API key', provider: 'openai' };
  } catch (error) {
    return { connected: false, error: error.message, provider: 'openai' };
  }
}

/**
 * Generate response using the best available AI provider
 * Priority: Local Ollama (if connected) > Gemini > OpenAI > Fallback
 */
export async function generateWithAI(prompt, options = {}) {
  const {
    model = 'auto', // 'auto', 'ollama', 'gemini', 'openai'
    ollamaUrl = DEFAULT_OLLAMA_URL,
    ollamaModel = 'qwen3:8b',
    geminiApiKey = null,
    openaiApiKey = null,
    temperature = 0.7,
    maxTokens = 4096,
  } = options;

  // Strategy 1: Try Local Ollama if not explicitly disabled
  if (model === 'auto' || model === 'ollama') {
    const ollamaStatus = await checkOllamaConnection(ollamaUrl);
    if (ollamaStatus.connected) {
      return await generateWithOllama(prompt, {
        model: ollamaModel,
        ollamaUrl,
        temperature,
        maxTokens
      });
    }
  }

  // Strategy 2: Try Gemini if not explicitly disabled
  if (model === 'auto' || model === 'gemini') {
    if (geminiApiKey) {
      const geminiStatus = await checkGeminiConnection(geminiApiKey);
      if (geminiStatus.connected) {
        return await generateWithGemini(prompt, {
          apiKey: geminiApiKey,
          temperature,
          maxTokens
        });
      }
    }
  }

  // Strategy 3: Try OpenAI if available
  if (model === 'auto' || model === 'openai') {
    if (openaiApiKey) {
      const openaiStatus = await checkOpenAIConnection(openaiApiKey);
      if (openaiStatus.connected) {
        return await generateWithOpenAI(prompt, {
          apiKey: openaiApiKey,
          temperature,
          maxTokens
        });
      }
    }
  }

  // All failed
  return {
    success: false,
    error: 'No AI providers available. Please configure Ollama, Gemini, or OpenAI.',
    availableProviders: ['ollama', 'gemini', 'openai']
  };
}

/**
 * Generate with Local Ollama
 */
export async function generateWithOllama(prompt, options = {}) {
  const {
    model = 'qwen3:8b',
    ollamaUrl = DEFAULT_OLLAMA_URL,
    temperature = 0.7,
    maxTokens = 4096,
  } = options;

  try {
    const response = await fetch(`${ollamaUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt,
        stream: false,
        options: {
          temperature,
          num_predict: maxTokens,
        }
      }),
      timeout: 300000 // 5 minutes for Ollama
    });

    if (!response.ok) {
      throw new Error(`Ollama error: ${response.status}`);
    }

    const data = await response.json();
    return {
      success: true,
      response: data.response,
      model: data.model,
      provider: 'ollama',
      totalDuration: data.total_duration,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
      provider: 'ollama'
    };
  }
}

/**
 * Generate with Google Gemini
 * Supports project ID and multiple models
 * Includes quota handling and retry logic
 */
export async function generateWithGemini(prompt, options = {}) {
  const {
    apiKey,
    projectId = null,
    temperature = 0.7,
    maxTokens = 4096,
    model = 'gemini-2.5-pro',
    retryCount = 0,
    maxRetries = 2
  } = options;

  if (!apiKey) {
    return {
      success: false,
      error: 'Gemini API key not provided',
      provider: 'gemini'
    };
  }

  try {
    // Build URL - can use project ID for Vertex AI style or direct API key
    let url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature,
          maxOutputTokens: maxTokens,
        },
        safetySettings: [
          { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
          { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
          { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
          { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' }
        ]
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMessage = errorData.error?.message || '';
      const statusCode = response.status;

      // Handle rate limiting / quota exceeded
      if (statusCode === 429 || errorMessage.includes('quota') || errorMessage.includes('rate')) {
        if (retryCount < maxRetries) {
          // Wait and retry with exponential backoff
          const waitTime = Math.pow(2, retryCount + 1) * 1000; // 2s, 4s, 8s
          console.log(`Gemini rate limit hit, waiting ${waitTime}ms before retry ${retryCount + 1}/${maxRetries}`);
          await new Promise(resolve => setTimeout(resolve, waitTime));

          return generateWithGemini(prompt, {
            ...options,
            retryCount: retryCount + 1
          });
        }

        return {
          success: false,
          error: `Gemini quota exceeded. Try: 1) Wait a minute, 2) Use a different model (gemini-1.5-flash is faster), 3) Check your API quota at https://console.cloud.google.com/apis/api/generativelanguage.googleapis.com/quotas`,
          provider: 'gemini',
          isQuotaError: true
        };
      }

      // Handle model not found
      if (statusCode === 404 || errorMessage.includes('not found')) {
        return {
          success: false,
          error: `Model "${model}" not available. Try gemini-1.5-flash or gemini-1.5-pro instead.`,
          provider: 'gemini'
        };
      }

      // Handle invalid API key
      if (statusCode === 400 || statusCode === 401 || errorMessage.includes('API key')) {
        return {
          success: false,
          error: 'Invalid Gemini API key. Get a free key at https://makersuite.google.com/app/apikey',
          provider: 'gemini'
        };
      }

      throw new Error(`Gemini error (${statusCode}): ${errorMessage || 'Unknown error'}`);
    }

    const data = await response.json();

    // Check for blocked content
    if (data.candidates?.[0]?.finishReason === 'SAFETY') {
      return {
        success: false,
        error: 'Content was blocked by safety filters. Try rephrasing the prompt.',
        provider: 'gemini'
      };
    }

    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

    if (!generatedText) {
      return {
        success: false,
        error: 'Gemini returned empty response. Try again or use a different model.',
        provider: 'gemini'
      };
    }

    return {
      success: true,
      response: generatedText,
      model,
      projectId,
      provider: 'gemini',
      usage: data.usageMetadata
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
      provider: 'gemini'
    };
  }
}

/**
 * Generate with OpenAI (GPT-4/GPT-3.5)
 */
export async function generateWithOpenAI(prompt, options = {}) {
  const {
    apiKey,
    temperature = 0.7,
    maxTokens = 4096,
    model = 'gpt-4'
  } = options;

  if (!apiKey) {
    return {
      success: false,
      error: 'OpenAI API key not provided',
      provider: 'openai'
    };
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        temperature,
        max_tokens: maxTokens
      }),
      timeout: 60000
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`OpenAI error: ${errorData.error?.message || response.status}`);
    }

    const data = await response.json();
    const generatedText = data.choices?.[0]?.message?.content || '';

    return {
      success: true,
      response: generatedText,
      model: data.model,
      provider: 'openai',
      usage: data.usage
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
      provider: 'openai'
    };
  }
}

/**
 * Analyze mobile for benchmark using best available provider
 */
export async function analyzeMobileForBenchmark(mobile, rules, options = {}) {
  const prompt = `You are a mobile phone benchmark analyzer. Analyze the following mobile phone specifications and provide benchmark scores.

MOBILE DATA:
Brand: ${mobile.brand}
Model: ${mobile.model}
Sections: ${JSON.stringify(mobile.sections, null, 2)}
RAM/Storage Options: ${JSON.stringify(mobile.ramStorage, null, 2)}
Price: ${JSON.stringify(mobile.Price, null, 2)}

SCORING RULES:
${JSON.stringify(rules, null, 2)}

TASK:
1. Analyze each specification category
2. Calculate scores (0-100) for each category based on the rules
3. Identify the chipset/processor tier
4. Normalize any spelling mistakes in specs
5. Generate a meta description and tags

Return a JSON object with scores for each category.`;

  return await generateWithAI(prompt, {
    model: options.model || 'auto',
    ollamaUrl: options.ollamaUrl,
    ollamaModel: options.ollamaModel,
    geminiApiKey: options.geminiApiKey,
    openaiApiKey: options.openaiApiKey,
    temperature: 0.3, // Lower for consistency
    maxTokens: 2000
  });
}

/**
 * Generate benchmark rules using best available provider
 */
export async function generateBenchmarkRules(existingRules, userInput, options = {}) {
  const prompt = `You are an expert in mobile phone specifications and benchmarking. Create comprehensive benchmark scoring rules for mobile phones.

${existingRules ? `Current Rules:\n${JSON.stringify(existingRules, null, 2)}\n` : ''}

${userInput ? `User Requirements:\n${userInput}\n` : ''}

Generate a JSON object with:
{
  "version": "1.0",
  "categories": {
    "processor": { "weight": 0.25, "scoring": {...} },
    "ram": { "weight": 0.15, "scoring": {...} },
    "storage": { "weight": 0.10, "scoring": {...} },
    "display": { "weight": 0.15, "scoring": {...} },
    "camera": { "weight": 0.15, "scoring": {...} },
    "battery": { "weight": 0.10, "scoring": {...} },
    "price": { "weight": 0.10, "scoring": {...} }
  },
  "overall_calculation": "weighted average of all categories"
}

Return ONLY valid JSON, no markdown or extra text.`;

  return await generateWithAI(prompt, {
    model: options.model || 'auto',
    ollamaUrl: options.ollamaUrl,
    ollamaModel: options.ollamaModel,
    geminiApiKey: options.geminiApiKey,
    openaiApiKey: options.openaiApiKey,
    temperature: 0.5,
    maxTokens: 2000
  });
}

/**
 * Generate using a specific model from database
 * This is the preferred method when using stored AI models
 */
export async function generateWithStoredModel(prompt, modelConfig, options = {}) {
  const {
    type,
    baseUrl,
    modelName,
    apiKey, // Should be decrypted before passing
    projectId
  } = modelConfig;

  const { temperature = 0.7, maxTokens = 4096 } = options;

  switch (type) {
    case 'ollama':
      return await generateWithOllama(prompt, {
        model: modelName,
        ollamaUrl: baseUrl,
        temperature,
        maxTokens
      });

    case 'gemini':
      return await generateWithGemini(prompt, {
        apiKey,
        projectId,
        model: modelName,
        temperature,
        maxTokens
      });

    case 'openai':
      return await generateWithOpenAI(prompt, {
        apiKey,
        model: modelName,
        temperature,
        maxTokens
      });

    default:
      return {
        success: false,
        error: `Unknown model type: ${type}`,
        provider: type
      };
  }
}

/**
 * Get available Gemini models
 */
export async function getGeminiModels(apiKey) {
  if (!apiKey) {
    return { success: false, error: 'No API key provided' };
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`,
      { method: 'GET' }
    );

    if (response.ok) {
      const data = await response.json();
      const models = data.models
        ?.filter(m => m.supportedGenerationMethods?.includes('generateContent'))
        ?.map(m => ({
          id: m.name.split('/').pop(),
          name: m.displayName,
          description: m.description,
          inputTokenLimit: m.inputTokenLimit,
          outputTokenLimit: m.outputTokenLimit
        })) || [];

      return { success: true, models };
    }

    return { success: false, error: 'Failed to fetch models' };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Get available Ollama models
 */
export async function getOllamaModels(ollamaUrl = DEFAULT_OLLAMA_URL) {
  try {
    const response = await fetch(`${ollamaUrl}/api/tags`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });

    if (response.ok) {
      const data = await response.json();
      const models = data.models?.map(m => ({
        id: m.name,
        name: m.name,
        size: m.size,
        modifiedAt: m.modified_at
      })) || [];

      return { success: true, models };
    }

    return { success: false, error: 'Failed to fetch models' };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
