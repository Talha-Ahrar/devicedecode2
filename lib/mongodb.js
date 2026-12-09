// lib/mongodb.js - PRODUCTION OPTIMIZED
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB;

if (!uri) {
  throw new Error('MONGODB_URI is not defined in environment variables');
}

if (!dbName) {
  throw new Error('MONGODB_DB is not defined in environment variables');
}

// OPTIMIZED connection pool options for production
const options = {
  // Keep serverless instances lightweight. Large per-instance pools multiply
  // during traffic/crawler bursts and can exhaust the database connection cap.
  maxPoolSize: 10,
  minPoolSize: 0,
  maxIdleTimeMS: 60000,         // Close idle connections after 1 min
  serverSelectionTimeoutMS: 5000, // Fail fast (reduced from 10s)
  socketTimeoutMS: 45000,       // Socket timeout (reduced from 60s)
  connectTimeoutMS: 10000,      // Initial connection timeout
  heartbeatFrequencyMS: 10000,  // Check connection health every 10s
  retryWrites: true,
  retryReads: true,
  w: 'majority',                // Write concern
  journal: true,                // Ensure writes are journaled
  compressors: ['zlib'],        // Enable compression to reduce bandwidth
  zlibCompressionLevel: 6,      // Balanced compression
  readPreference: 'primaryPreferred', // Read from primary, fallback to secondary
  appName: 'devicedecode-app',
};

let client = null;
let clientPromise = null;
let cachedDb = null;

// Connection health check
function isConnected() {
  return client && client.topology && client.topology.isConnected();
}

async function createConnection() {
  try {
    if (process.env.NODE_ENV === 'development') {
      console.log('🔄 Creating new MongoDB connection...');
    }
    
    const newClient = new MongoClient(uri, options);
    await newClient.connect();
    
    // Verify connection with ping
    const admin = newClient.db('admin');
    const pingResult = await admin.command({ ping: 1 });
    
    if (pingResult.ok !== 1) {
      throw new Error('MongoDB ping failed');
    }
    
    if (process.env.NODE_ENV === 'development') {
      console.log('✅ MongoDB connected successfully');
    }
    
    return newClient;
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    throw error;
  }
}

// Main connection function with retry logic
async function connect() {
  // Return existing connection if valid
  if (isConnected()) {
    if (process.env.NODE_ENV === 'development') {
      console.log('♻️  Reusing existing MongoDB connection');
    }
    return client;
  }

  // Reset if connection was lost
  if (client && !isConnected()) {
    if (process.env.NODE_ENV === 'development') {
      console.log('🔌 Connection lost, reconnecting...');
    }
    client = null;
    clientPromise = null;
    cachedDb = null;
  }

  // Create new connection
  const maxRetries = 3;
  let lastError;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      client = await createConnection();
      return client;
    } catch (error) {
      lastError = error;
      console.error(`Connection attempt ${attempt}/${maxRetries} failed:`, error.message);
      
      if (attempt < maxRetries) {
        // Exponential backoff: 1s, 2s, 4s
        const delay = Math.pow(2, attempt - 1) * 1000;
        console.log(`Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}

// Connect lazily. Starting a connection during module import can create an
// unhandled rejected promise when the database is temporarily unavailable.
if (process.env.NODE_ENV === 'development' && global._mongoClientPromise) {
  clientPromise = global._mongoClientPromise;
}

/**
 * Main function to get database connection
 * @returns {Promise<Db>} MongoDB database instance
 */
export async function connectDB() {
  try {
    // Return cached DB if connection is still alive
    if (cachedDb && isConnected()) {
      return cachedDb;
    }

    if (!clientPromise) {
      clientPromise = connect();
      if (process.env.NODE_ENV === 'development') {
        global._mongoClientPromise = clientPromise;
      }
    }

    // Get connected client
    const connectedClient = await clientPromise;
    
    // Get database instance
    cachedDb = connectedClient.db(dbName);
    
    return cachedDb;
  } catch (error) {
    console.error('Failed to get MongoDB connection:', error);
    
    // Reset everything on error
    client = null;
    clientPromise = null;
    cachedDb = null;
    
    if (process.env.NODE_ENV === 'development') {
      global._mongoClientPromise = null;
    }

    // The next request will retry. Do not create an unobserved promise here.
    throw new Error(`Database connection failed: ${error.message}`);
  }
}

/**
 * Check if MongoDB is healthy
 * @returns {Promise<boolean>}
 */
export async function checkHealth() {
  try {
    const db = await connectDB();
    const result = await db.command({ ping: 1 });
    return result.ok === 1;
  } catch (error) {
    console.error('MongoDB health check failed:', error);
    return false;
  }
}

/**
 * Graceful disconnection
 */
export async function disconnectDB() {
  try {
    if (client) {
      await client.close();
      client = null;
      clientPromise = null;
      cachedDb = null;
      
      if (process.env.NODE_ENV === 'development') {
        console.log('🔌 MongoDB disconnected');
      }
    }
  } catch (error) {
    console.error('Error during MongoDB disconnect:', error);
  }
}

/**
 * Get connection statistics
 * @returns {Object} Connection stats
 */
export function getConnectionStats() {
  if (!client) {
    return { connected: false };
  }

  return {
    connected: isConnected(),
    topology: client.topology ? {
      type: client.topology.constructor.name,
      servers: client.topology.s?.servers?.size || 0,
    } : null,
  };
}

export default clientPromise;
