// app/api/dashboard/benchmark/settings/route.js
// API for managing AI settings and connection (Local Ollama + Online APIs)
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';
import { checkOllamaConnection, checkGeminiConnection, checkOpenAIConnection } from '@/lib/aiProvider';

async function verifyToken(request) {
  const token = request.cookies.get('token')?.value;
  if (!token) return null;

  try {
    const decoded = verify(token, process.env.JWT_SECRET);
    return {
      userId: decoded.userId,
      email: decoded.email
    };
  } catch (error) {
    return null;
  }
}

async function ensureCollection(db, collectionName) {
  const collections = await db.listCollections().toArray();
  if (!collections.some(col => col.name === collectionName)) {
    await db.createCollection(collectionName);
  }
}

// GET - Get current AI settings
export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'benchmarkSettings');

    const settings = await db.collection('benchmarkSettings').findOne({ type: 'ai_config' });

    return NextResponse.json({
      success: true,
      data: settings || {
        provider: 'auto', // 'auto', 'ollama', 'gemini', 'openai'
        ollamaUrl: 'http://localhost:11434',
        ollamaModel: 'qwen3:8b',
        geminiApiKey: '',
        openaiApiKey: '',
        autoUpdateDays: 30,
        lastRulesUpdate: null,
        lastBenchmarkUpdate: null
      }
    });
  } catch (error) {
    console.error('GET settings error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST - Save AI settings and test connection
export async function POST(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { provider, ollamaUrl, ollamaModel, geminiApiKey, openaiApiKey, autoUpdateDays } = body;

    const db = await connectDB();
    await ensureCollection(db, 'benchmarkSettings');

    // Test all configured providers
    const connections = {};

    // Test Ollama
    if (ollamaUrl) {
      connections.ollama = await checkOllamaConnection(ollamaUrl);
    }

    // Test Gemini
    if (geminiApiKey) {
      connections.gemini = await checkGeminiConnection(geminiApiKey);
    }

    // Test OpenAI
    if (openaiApiKey) {
      connections.openai = await checkOpenAIConnection(openaiApiKey);
    }

    // Encrypt API keys (basic encryption - use proper encryption in production)
    const encryptApiKey = (key) => key ? Buffer.from(key).toString('base64') : '';
    const decryptApiKey = (encrypted) => encrypted ? Buffer.from(encrypted, 'base64').toString('utf-8') : '';

    const updateData = {
      type: 'ai_config',
      provider: provider || 'auto', // 'auto' = try best available
      ollamaUrl: ollamaUrl || 'http://localhost:11434',
      ollamaModel: ollamaModel || 'qwen3:8b',
      geminiApiKey: encryptApiKey(geminiApiKey), // Stored encrypted
      openaiApiKey: encryptApiKey(openaiApiKey), // Stored encrypted
      autoUpdateDays: autoUpdateDays || 30,
      connections, // Status of each provider
      updatedAt: new Date(),
      updatedBy: userData.userId
    };

    await db.collection('benchmarkSettings').updateOne(
      { type: 'ai_config' },
      { $set: updateData },
      { upsert: true }
    );

    // Return without sensitive keys
    const safeData = { ...updateData };
    delete safeData.geminiApiKey;
    delete safeData.openaiApiKey;

    return NextResponse.json({
      success: true,
      data: safeData,
      connections
    });
  } catch (error) {
    console.error('POST settings error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT - Test connection only
export async function PUT(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { ollamaUrl, geminiApiKey, openaiApiKey } = body;

    const connections = {};

    // Test Ollama
    if (ollamaUrl) {
      connections.ollama = await checkOllamaConnection(ollamaUrl);
    }

    // Test Gemini
    if (geminiApiKey) {
      connections.gemini = await checkGeminiConnection(geminiApiKey);
    }

    // Test OpenAI
    if (openaiApiKey) {
      connections.openai = await checkOpenAIConnection(openaiApiKey);
    }

    return NextResponse.json({
      success: true,
      connections
    });
  } catch (error) {
    console.error('PUT test connection error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
