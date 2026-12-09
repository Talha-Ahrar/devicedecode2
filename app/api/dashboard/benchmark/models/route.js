// app/api/dashboard/benchmark/models/route.js
// API for managing AI models (Local + Online) - Stored in DB collection
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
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
    // Create indexes
    if (collectionName === 'aiModels') {
      await db.collection(collectionName).createIndex({ type: 1 });
      await db.collection(collectionName).createIndex({ isActive: 1 });
      await db.collection(collectionName).createIndex({ isDefault: 1 });
    }
  }
}

// Encrypt/Decrypt API keys (basic - use proper encryption in production)
const encryptApiKey = (key) => key ? Buffer.from(key).toString('base64') : '';
const decryptApiKey = (encrypted) => encrypted ? Buffer.from(encrypted, 'base64').toString('utf-8') : '';

// GET - Get all AI models
export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'aiModels');

    const models = await db.collection('aiModels').find({}).sort({ createdAt: -1 }).toArray();

    // Test connections for all models
    const modelsWithStatus = await Promise.all(models.map(async (model) => {
      let connectionStatus = { connected: false };

      if (model.type === 'ollama') {
        connectionStatus = await checkOllamaConnection(model.baseUrl);
      } else if (model.type === 'gemini') {
        connectionStatus = await checkGeminiConnection(decryptApiKey(model.apiKey));
      } else if (model.type === 'openai') {
        connectionStatus = await checkOpenAIConnection(decryptApiKey(model.apiKey));
      }

      return {
        ...model,
        apiKey: model.apiKey ? '********' : '', // Hide API key
        connectionStatus
      };
    }));

    // Get default model
    const defaultModel = models.find(m => m.isDefault) || models[0] || null;

    return NextResponse.json({
      success: true,
      data: {
        models: modelsWithStatus,
        defaultModel: defaultModel ? defaultModel._id : null,
        totalModels: models.length
      }
    });
  } catch (error) {
    console.error('GET models error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST - Add new AI model
export async function POST(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      name,
      type, // 'ollama', 'gemini', 'openai'
      baseUrl, // For Ollama
      modelName, // e.g., 'qwen3:8b', 'gemini-1.5-pro', 'gpt-4'
      apiKey, // For online providers
      projectId, // For Gemini (optional)
      isDefault = false,
      isActive = true,
      description = ''
    } = body;

    // Validation
    if (!name || !type) {
      return NextResponse.json({ success: false, error: 'Name and type are required' }, { status: 400 });
    }

    if (type === 'ollama' && !baseUrl) {
      return NextResponse.json({ success: false, error: 'Base URL is required for Ollama' }, { status: 400 });
    }

    if ((type === 'gemini' || type === 'openai') && !apiKey) {
      return NextResponse.json({ success: false, error: 'API key is required for online providers' }, { status: 400 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'aiModels');

    // Test connection before saving
    let connectionStatus = { connected: false };
    if (type === 'ollama') {
      connectionStatus = await checkOllamaConnection(baseUrl);
    } else if (type === 'gemini') {
      connectionStatus = await checkGeminiConnection(apiKey);
    } else if (type === 'openai') {
      connectionStatus = await checkOpenAIConnection(apiKey);
    }

    // If this is set as default, unset other defaults
    if (isDefault) {
      await db.collection('aiModels').updateMany(
        { isDefault: true },
        { $set: { isDefault: false } }
      );
    }

    const newModel = {
      name,
      type,
      baseUrl: type === 'ollama' ? baseUrl : null,
      modelName: modelName || getDefaultModelName(type),
      apiKey: (type === 'gemini' || type === 'openai') ? encryptApiKey(apiKey) : null,
      projectId: type === 'gemini' ? projectId : null,
      isDefault,
      isActive,
      description,
      connectionStatus: { connected: connectionStatus.connected },
      createdAt: new Date(),
      createdBy: userData.userId,
      updatedAt: new Date()
    };

    const result = await db.collection('aiModels').insertOne(newModel);

    return NextResponse.json({
      success: true,
      data: {
        ...newModel,
        _id: result.insertedId,
        apiKey: apiKey ? '********' : '',
        connectionStatus
      },
      message: connectionStatus.connected
        ? `Model "${name}" added and connected successfully!`
        : `Model "${name}" added but connection failed: ${connectionStatus.error}`
    });
  } catch (error) {
    console.error('POST model error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT - Update AI model
export async function PUT(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const {
      id,
      name,
      baseUrl,
      modelName,
      apiKey,
      projectId,
      isDefault,
      isActive,
      description,
      action // 'test' for connection test only, 'setDefault' to set as default
    } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'Model ID is required' }, { status: 400 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'aiModels');

    const existingModel = await db.collection('aiModels').findOne({ _id: new ObjectId(id) });
    if (!existingModel) {
      return NextResponse.json({ success: false, error: 'Model not found' }, { status: 404 });
    }

    // Test connection only
    if (action === 'test') {
      let connectionStatus = { connected: false };
      const testApiKey = apiKey || decryptApiKey(existingModel.apiKey);
      const testBaseUrl = baseUrl || existingModel.baseUrl;

      if (existingModel.type === 'ollama') {
        connectionStatus = await checkOllamaConnection(testBaseUrl);
      } else if (existingModel.type === 'gemini') {
        connectionStatus = await checkGeminiConnection(testApiKey);
      } else if (existingModel.type === 'openai') {
        connectionStatus = await checkOpenAIConnection(testApiKey);
      }

      // Update connection status in DB
      await db.collection('aiModels').updateOne(
        { _id: new ObjectId(id) },
        { $set: { connectionStatus: { connected: connectionStatus.connected }, updatedAt: new Date() } }
      );

      return NextResponse.json({
        success: true,
        connectionStatus,
        message: connectionStatus.connected ? 'Connection successful!' : `Connection failed: ${connectionStatus.error}`
      });
    }

    // Set as default
    if (action === 'setDefault') {
      await db.collection('aiModels').updateMany(
        { isDefault: true },
        { $set: { isDefault: false } }
      );
      await db.collection('aiModels').updateOne(
        { _id: new ObjectId(id) },
        { $set: { isDefault: true, updatedAt: new Date() } }
      );
      return NextResponse.json({
        success: true,
        message: `"${existingModel.name}" is now the default model`
      });
    }

    // Full update
    const updateData = {
      updatedAt: new Date()
    };

    if (name !== undefined) updateData.name = name;
    if (baseUrl !== undefined) updateData.baseUrl = baseUrl;
    if (modelName !== undefined) updateData.modelName = modelName;
    if (projectId !== undefined) updateData.projectId = projectId;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (description !== undefined) updateData.description = description;

    // Handle API key update
    if (apiKey && apiKey !== '********') {
      updateData.apiKey = encryptApiKey(apiKey);
    }

    // Handle isDefault
    if (isDefault === true) {
      await db.collection('aiModels').updateMany(
        { isDefault: true },
        { $set: { isDefault: false } }
      );
      updateData.isDefault = true;
    } else if (isDefault === false) {
      updateData.isDefault = false;
    }

    await db.collection('aiModels').updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    const updatedModel = await db.collection('aiModels').findOne({ _id: new ObjectId(id) });

    return NextResponse.json({
      success: true,
      data: {
        ...updatedModel,
        apiKey: updatedModel.apiKey ? '********' : ''
      },
      message: 'Model updated successfully'
    });
  } catch (error) {
    console.error('PUT model error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE - Remove AI model
export async function DELETE(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Model ID is required' }, { status: 400 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'aiModels');

    const model = await db.collection('aiModels').findOne({ _id: new ObjectId(id) });
    if (!model) {
      return NextResponse.json({ success: false, error: 'Model not found' }, { status: 404 });
    }

    await db.collection('aiModels').deleteOne({ _id: new ObjectId(id) });

    // If deleted model was default, set another as default
    if (model.isDefault) {
      const anotherModel = await db.collection('aiModels').findOne({});
      if (anotherModel) {
        await db.collection('aiModels').updateOne(
          { _id: anotherModel._id },
          { $set: { isDefault: true } }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: `Model "${model.name}" deleted successfully`
    });
  } catch (error) {
    console.error('DELETE model error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// Helper function to get default model name based on type
function getDefaultModelName(type) {
  switch (type) {
    case 'ollama':
      return 'qwen3:8b';
    case 'gemini':
      return 'gemini-1.5-pro';
    case 'openai':
      return 'gpt-4';
    default:
      return '';
  }
}
