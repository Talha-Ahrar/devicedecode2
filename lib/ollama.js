// lib/ollama.js - Ollama AI Service Integration (Server-side only)

const DEFAULT_OLLAMA_URL = 'http://localhost:11434';

/**
 * Check if Ollama is running and accessible
 */
export async function checkOllamaConnection(ollamaUrl = DEFAULT_OLLAMA_URL) {
  try {
    const response = await fetch(`${ollamaUrl}/api/tags`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });

    if (response.ok) {
      const data = await response.json();
      return {
        connected: true,
        models: data.models || [],
        url: ollamaUrl
      };
    }
    return { connected: false, error: 'Ollama not responding' };
  } catch (error) {
    return { connected: false, error: error.message };
  }
}

/**
 * Generate response from Ollama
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
    });

    if (!response.ok) {
      throw new Error(`Ollama error: ${response.status}`);
    }

    const data = await response.json();
    return {
      success: true,
      response: data.response,
      model: data.model,
      totalDuration: data.total_duration,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Analyze mobile specs and generate benchmark scores
 */
export async function analyzeMobileForBenchmark(mobile, rules, options = {}) {
  const {
    model = 'qwen3:8b',
    ollamaUrl = DEFAULT_OLLAMA_URL,
  } = options;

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

IMPORTANT: Return ONLY valid JSON in this exact format (no markdown, no explanation):
{
  "scores": {
    "overall": <0-100>,
    "performance": <0-100>,
    "display": <0-100>,
    "camera": <0-100>,
    "battery": <0-100>,
    "build": <0-100>,
    "value": <0-100>
  },
  "normalizedSpecs": {
    "chipset": "<normalized chipset name>",
    "chipsetTier": "<flagship|upper-mid|mid|budget>",
    "gpu": "<normalized GPU name>",
    "displayType": "<normalized display type>",
    "mainCamera": "<main camera specs>",
    "batteryCapacity": <number in mAh>,
    "chargingSpeed": <number in watts>,
    "maxRam": <number in GB>,
    "maxStorage": <number in GB>
  },
  "metaDescription": "<SEO meta description for benchmark page>",
  "tags": ["<tag1>", "<tag2>", "<tag3>", "<tag4>", "<tag5>"],
  "unknownComponents": ["<any component not found in rules>"]
}`;

  const result = await generateWithOllama(prompt, { model, ollamaUrl, temperature: 0.3 });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  try {
    let jsonStr = result.response;
    const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonStr = jsonMatch[0];
    }

    const parsed = JSON.parse(jsonStr);
    return {
      success: true,
      data: parsed,
      model: result.model,
    };
  } catch (error) {
    return {
      success: false,
      error: `Failed to parse AI response: ${error.message}`,
      rawResponse: result.response,
    };
  }
}

/**
 * Generate or update benchmark rules using AI
 */
export async function generateBenchmarkRules(existingRules = {}, userInput = null, options = {}) {
  const {
    model = 'qwen3:8b',
    ollamaUrl = DEFAULT_OLLAMA_URL,
  } = options;

  let contextPrompt = '';
  if (userInput) {
    contextPrompt = `\nUSER PROVIDED INFO:\n${userInput}\n`;
  }

  // Simpler, more direct prompt
  const prompt = `/no_think
You are a JSON generator. Generate mobile phone benchmark scoring rules.
${contextPrompt}
Output ONLY this JSON structure with real values (no comments, no markdown):

{"version":"${new Date().toISOString().split('T')[0]}","chipsets":{"Snapdragon 8 Gen 3":{"score":98,"tier":"flagship"},"Snapdragon 8 Gen 2":{"score":95,"tier":"flagship"},"Snapdragon 8 Gen 1":{"score":90,"tier":"flagship"},"Snapdragon 888":{"score":85,"tier":"flagship"},"Dimensity 9300":{"score":97,"tier":"flagship"},"Dimensity 9200":{"score":94,"tier":"flagship"},"Dimensity 8300":{"score":80,"tier":"upper-mid"},"Dimensity 8200":{"score":78,"tier":"upper-mid"},"Dimensity 7300":{"score":70,"tier":"mid"},"Dimensity 7200":{"score":68,"tier":"mid"},"Dimensity 6300":{"score":55,"tier":"budget"},"A18 Pro":{"score":100,"tier":"flagship"},"A17 Pro":{"score":98,"tier":"flagship"},"A16":{"score":95,"tier":"flagship"},"Exynos 2400":{"score":93,"tier":"flagship"},"Exynos 2200":{"score":88,"tier":"flagship"},"Kirin 9000":{"score":90,"tier":"flagship"},"Snapdragon 7 Gen 3":{"score":72,"tier":"mid"},"Snapdragon 6 Gen 1":{"score":60,"tier":"mid"},"Helio G99":{"score":50,"tier":"budget"},"Helio G85":{"score":40,"tier":"budget"}},"ram":{"4":40,"6":55,"8":70,"12":85,"16":95,"18":100},"battery":{"ranges":[{"min":0,"max":3000,"score":30},{"min":3001,"max":4000,"score":50},{"min":4001,"max":5000,"score":70},{"min":5001,"max":6000,"score":85},{"min":6001,"max":10000,"score":100}]},"charging":{"ranges":[{"min":0,"max":18,"score":30},{"min":19,"max":33,"score":50},{"min":34,"max":67,"score":70},{"min":68,"max":120,"score":85},{"min":121,"max":300,"score":100}]},"display":{"LTPO AMOLED":100,"AMOLED":90,"Super AMOLED":92,"Dynamic AMOLED":95,"OLED":88,"IPS LCD":60,"LCD":50,"TFT":40},"refreshRate":{"60":50,"90":70,"120":85,"144":95,"165":100},"camera":{"ranges":[{"min":0,"max":12,"score":30},{"min":13,"max":48,"score":60},{"min":49,"max":108,"score":80},{"min":109,"max":250,"score":100}]},"build":{"ipRatings":{"IP68":100,"IP67":90,"IP65":80,"IP64":70,"IP54":60,"IP53":50,"none":30},"materials":{"Titanium":100,"Ceramic":95,"Glass":85,"Aluminum":75,"Plastic":50}}}

Add more chipsets if you know them. Return ONLY the JSON object.`;

  console.log('Generating benchmark rules with AI...');
  const result = await generateWithOllama(prompt, { model, ollamaUrl, temperature: 0.1, maxTokens: 8192 });

  if (!result.success) {
    console.error('AI generation failed:', result.error);
    return { success: false, error: result.error };
  }

  console.log('AI response received, parsing...');

  try {
    let jsonStr = result.response;

    // Remove thinking tags if present (qwen3 specific)
    jsonStr = jsonStr.replace(/<think>[\s\S]*?<\/think>/g, '');

    // Remove markdown code blocks
    jsonStr = jsonStr.replace(/```json\s*/g, '').replace(/```\s*/g, '');

    // Find JSON object
    const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonStr = jsonMatch[0];
    }

    // Clean up common issues
    jsonStr = jsonStr.trim();

    const parsed = JSON.parse(jsonStr);
    console.log('Rules parsed successfully');
    return {
      success: true,
      rules: parsed,
      model: result.model,
    };
  } catch (error) {
    console.error('JSON parse error:', error.message);
    console.error('Raw response (first 500 chars):', result.response?.substring(0, 500));

    // Return default rules if parsing fails
    const defaultRules = getDefaultRules();
    console.log('Using default rules due to parse error');
    return {
      success: true,
      rules: defaultRules,
      model: result.model,
      warning: 'Used default rules due to AI response parse error'
    };
  }
}

/**
 * Get default benchmark rules (fallback)
 */
function getDefaultRules() {
  return {
    version: new Date().toISOString().split('T')[0],
    chipsets: {
      "Snapdragon 8 Gen 3": { score: 98, tier: "flagship" },
      "Snapdragon 8 Gen 2": { score: 95, tier: "flagship" },
      "Snapdragon 8 Gen 1": { score: 90, tier: "flagship" },
      "Snapdragon 888": { score: 85, tier: "flagship" },
      "Snapdragon 870": { score: 82, tier: "flagship" },
      "Dimensity 9300": { score: 97, tier: "flagship" },
      "Dimensity 9200": { score: 94, tier: "flagship" },
      "Dimensity 8300": { score: 80, tier: "upper-mid" },
      "Dimensity 8200": { score: 78, tier: "upper-mid" },
      "Dimensity 7300": { score: 70, tier: "mid" },
      "Dimensity 7200": { score: 68, tier: "mid" },
      "Dimensity 6300": { score: 55, tier: "budget" },
      "Mediatek Dimensity 7300": { score: 70, tier: "mid" },
      "A18 Pro": { score: 100, tier: "flagship" },
      "A17 Pro": { score: 98, tier: "flagship" },
      "A16": { score: 95, tier: "flagship" },
      "Exynos 2400": { score: 93, tier: "flagship" },
      "Exynos 2200": { score: 88, tier: "flagship" },
      "Kirin 9000": { score: 90, tier: "flagship" },
      "Kirin 9000E": { score: 88, tier: "flagship" },
      "Kirin T90A": { score: 65, tier: "mid" },
      "Snapdragon 7 Gen 3": { score: 72, tier: "mid" },
      "Snapdragon 6 Gen 1": { score: 60, tier: "mid" },
      "Helio G99": { score: 50, tier: "budget" },
      "Helio G85": { score: 40, tier: "budget" }
    },
    ram: {
      "2": 20,
      "3": 30,
      "4": 40,
      "6": 55,
      "8": 70,
      "12": 85,
      "16": 95,
      "18": 100
    },
    battery: {
      ranges: [
        { min: 0, max: 3000, score: 30 },
        { min: 3001, max: 4000, score: 50 },
        { min: 4001, max: 5000, score: 70 },
        { min: 5001, max: 6000, score: 85 },
        { min: 6001, max: 15000, score: 100 }
      ]
    },
    charging: {
      ranges: [
        { min: 0, max: 18, score: 30 },
        { min: 19, max: 33, score: 50 },
        { min: 34, max: 67, score: 70 },
        { min: 68, max: 120, score: 85 },
        { min: 121, max: 300, score: 100 }
      ]
    },
    display: {
      "LTPO AMOLED": 100,
      "Dynamic AMOLED": 95,
      "Super AMOLED": 92,
      "AMOLED": 90,
      "OLED": 88,
      "IPS LCD": 60,
      "LCD": 50,
      "TFT": 40
    },
    refreshRate: {
      "60": 50,
      "90": 70,
      "120": 85,
      "144": 95,
      "165": 100
    },
    camera: {
      ranges: [
        { min: 0, max: 12, score: 30 },
        { min: 13, max: 48, score: 60 },
        { min: 49, max: 108, score: 80 },
        { min: 109, max: 250, score: 100 }
      ]
    },
    build: {
      ipRatings: {
        "IP68": 100,
        "IP67": 90,
        "IP65": 80,
        "IP64": 70,
        "IP54": 60,
        "IP53": 50,
        "none": 30
      },
      materials: {
        "Titanium": 100,
        "Ceramic": 95,
        "Glass": 85,
        "Aluminum": 75,
        "Plastic": 50
      }
    }
  };
}

/**
 * Ask AI about unknown component and get scoring suggestion
 */
export async function askAboutComponent(componentType, componentName, userInfo = null, options = {}) {
  const {
    model = 'qwen3:8b',
    ollamaUrl = DEFAULT_OLLAMA_URL,
  } = options;

  let userContext = '';
  if (userInfo) {
    userContext = `
USER PROVIDED INFO ABOUT THIS COMPONENT:
${userInfo}
`;
  }

  const prompt = `You are a mobile phone hardware expert.

COMPONENT TYPE: ${componentType}
COMPONENT NAME: ${componentName}
${userContext}
TASK:
Analyze this component and provide scoring information.

IMPORTANT: Return ONLY valid JSON (no markdown, no explanation):
{
  "name": "<normalized/corrected name>",
  "score": <0-100>,
  "tier": "<flagship|upper-mid|mid|budget>",
  "notes": "<brief description>",
  "needsUserInput": <true if you're uncertain and need more info, false otherwise>,
  "question": "<question to ask user if needsUserInput is true, otherwise null>"
}`;

  const result = await generateWithOllama(prompt, { model, ollamaUrl, temperature: 0.3 });

  if (!result.success) {
    return { success: false, error: result.error };
  }

  try {
    let jsonStr = result.response;
    const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonStr = jsonMatch[0];
    }

    const parsed = JSON.parse(jsonStr);
    return {
      success: true,
      data: parsed,
    };
  } catch (error) {
    return {
      success: false,
      error: `Failed to parse AI response: ${error.message}`,
      rawResponse: result.response,
    };
  }
}

export default {
  checkOllamaConnection,
  generateWithOllama,
  analyzeMobileForBenchmark,
  generateBenchmarkRules,
  askAboutComponent,
};
