// scripts/setup-database.js - Run this once to create all indexes
// Usage: node scripts/setup-database.js

import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// 1. Setup paths and load environment variables IMMEDIATELY
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const envPath = join(__dirname, '..', '.env');

config({ path: envPath });

// 2. Verify variables BEFORE importing the DB library
if (!process.env.MONGODB_URI) {
  console.error('❌ Error: MONGODB_URI not found in .env');
  console.error(`   Looking for file at: ${envPath}`);
  process.exit(1);
}

console.log('✅ Environment variables loaded');
console.log(`   Database: ${process.env.MONGODB_DB}\n`);

// 3. Use dynamic import to ensure process.env is ready
const { connectDB, disconnectDB } = await import('../lib/mongodb.js');

const COLLECTIONS_CONFIG = {
  mobiles: [
    { keys: { isActive: 1, releaseDate: -1 }, options: { name: 'idx_active_releaseDate' } },
    { keys: { isActive: 1, releaseDate: 1, expectedReleaseDate: 1 }, options: { name: 'idx_active_upcoming' } },
    { keys: { isActive: 1, 'views.default': -1 }, options: { name: 'idx_active_views' } },
    { keys: { slug: 1 }, options: { name: 'idx_slug', unique: true } },
    { keys: { brand: 1, model: 1 }, options: { name: 'idx_brand_model' } }
  ],
  comparisons: [
    { keys: { count: -1 }, options: { name: 'idx_count_desc' } },
    { keys: { comparisonKey: 1 }, options: { name: 'idx_comparisonKey', unique: true } }
  ],
  articles: [
    { keys: { isActive: 1, createdAt: -1 }, options: { name: 'idx_active_created' } },
    { keys: { slug: 1 }, options: { name: 'idx_slug', unique: true } }
  ],
  news: [
    { keys: { isActive: 1, createdAt: -1 }, options: { name: 'idx_active_created' } },
    { keys: { slug: 1 }, options: { name: 'idx_slug', unique: true } }
  ],
  gadgets: [
    { keys: { isActive: 1, createdAt: -1 }, options: { name: 'idx_active_created' } },
    { keys: { slug: 1 }, options: { name: 'idx_slug', unique: true } }
  ]
};

async function createIndexes() {
  console.log('🚀 Starting database setup...\n');
  
  try {
    const db = await connectDB();
    console.log('✅ Connected to database:', db.databaseName, '\n');

    let totalIndexesCreated = 0;
    let totalErrors = 0;

    for (const [collectionName, indexes] of Object.entries(COLLECTIONS_CONFIG)) {
      console.log(`📦 Processing collection: ${collectionName}`);
      const collection = db.collection(collectionName);

      const collections = await db.listCollections({ name: collectionName }).toArray();
      if (collections.length === 0) {
        console.log(`   ⚠️  Collection doesn't exist yet, skipping...`);
        continue;
      }

      const existingIndexes = await collection.indexes();
      const existingIndexNames = existingIndexes.map(idx => idx.name);

      for (const indexSpec of indexes) {
        const indexName = indexSpec.options.name;
        try {
          if (existingIndexNames.includes(indexName)) {
            console.log(`   ✓ Index '${indexName}' already exists`);
            continue;
          }
          await collection.createIndex(indexSpec.keys, indexSpec.options);
          console.log(`   ✅ Created index '${indexName}'`);
          totalIndexesCreated++;
        } catch (error) {
          if (error.code === 85) {
            console.log(`   ⚠️  Index '${indexName}' exists with different options`);
          } else {
            console.error(`   ❌ Error creating index '${indexName}':`, error.message);
            totalErrors++;
          }
        }
      }
      const currentIndexes = await collection.indexes();
      console.log(`   📊 Total indexes: ${currentIndexes.length}\n`);
    }

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('✨ Database setup completed!');
    console.log(`   • New indexes created: ${totalIndexesCreated}`);
    console.log(`   • Errors: ${totalErrors}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

async function verifyIndexUsage() {
  console.log('🔍 Verifying index usage...\n');
  try {
    const db = await connectDB();
    const collection = db.collection('mobiles');
    
    // Check if there's data to test with
    const count = await collection.countDocuments();
    if (count === 0) {
      console.log('⚠️  Mobiles collection is empty. Skipping index scan test.');
      return;
    }

    const explain = await collection
      .find({ isActive: true })
      .sort({ releaseDate: -1 })
      .limit(5)
      .explain('executionStats');

    const stage = explain.executionStats.executionStages;
    const isUsingIndex = stage.stage === 'IXSCAN' || stage.inputStage?.stage === 'IXSCAN';
    
    if (isUsingIndex) {
      console.log('✅ Query is using index scan (IXSCAN) - GOOD!');
    } else {
      console.log('⚠️  Query is using collection scan (COLLSCAN) - PERFORMANCE RISK!');
    }
  } catch (error) {
    console.error('Error verifying index usage:', error.message);
  }
}

// Main execution
(async () => {
  await createIndexes();
  await verifyIndexUsage();
  await disconnectDB();
  process.exit(0);
})();