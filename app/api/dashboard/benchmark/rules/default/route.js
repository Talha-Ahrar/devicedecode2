// app/api/dashboard/benchmark/rules/default/route.js
// API for using default benchmark rules without AI
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';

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

// Default rules - no AI required
function getDefaultRules() {
  return {
    version: new Date().toISOString().split('T')[0],
    android: {
      chipsets: {
      // Flagship
      "Snapdragon 8 Elite": { score: 100, tier: "flagship" },
      "Snapdragon 8 Gen 3": { score: 98, tier: "flagship" },
      "Snapdragon 8 Gen 2": { score: 95, tier: "flagship" },
      "Snapdragon 8 Gen 1": { score: 90, tier: "flagship" },
      "Snapdragon 8+ Gen 1": { score: 92, tier: "flagship" },
      "Snapdragon 888": { score: 85, tier: "flagship" },
      "Snapdragon 888+": { score: 87, tier: "flagship" },
      "Snapdragon 870": { score: 82, tier: "flagship" },
      "Dimensity 9400": { score: 99, tier: "flagship" },
      "Dimensity 9300": { score: 97, tier: "flagship" },
      "Dimensity 9200": { score: 94, tier: "flagship" },
      "Dimensity 9200+": { score: 95, tier: "flagship" },
      "Dimensity 9000": { score: 91, tier: "flagship" },
      "Dimensity 9000+": { score: 92, tier: "flagship" },
      "Dimensity 9500": { score: 100, tier: "flagship" },
      "Mediatek Dimensity 9500 (3 nm)": { score: 100, tier: "flagship" },
      "Exynos 2500": { score: 96, tier: "flagship" },
      "Exynos 2400": { score: 93, tier: "flagship" },
      "Exynos 2200": { score: 88, tier: "flagship" },
      "Exynos 2100": { score: 85, tier: "flagship" },
      "Kirin 9010": { score: 95, tier: "flagship" },
      "Kirin 9000s": { score: 92, tier: "flagship" },
      "Kirin 9000": { score: 90, tier: "flagship" },
      "Kirin 9000E": { score: 88, tier: "flagship" },
      "Google Tensor G4": { score: 92, tier: "flagship" },
      "Google Tensor G3": { score: 88, tier: "flagship" },

      // Upper-mid
      "Snapdragon 8s Gen 3": { score: 85, tier: "upper-mid" },
      "Snapdragon 7+ Gen 3": { score: 82, tier: "upper-mid" },
      "Snapdragon 7+ Gen 2": { score: 80, tier: "upper-mid" },
      "Dimensity 8300": { score: 80, tier: "upper-mid" },
      "Dimensity 8200": { score: 78, tier: "upper-mid" },
      "Dimensity 8100": { score: 76, tier: "upper-mid" },
      "Dimensity 8050": { score: 75, tier: "upper-mid" },

      // Mid-range
      "Snapdragon 7 Gen 3": { score: 72, tier: "mid" },
      "Snapdragon 7 Gen 1": { score: 68, tier: "mid" },
      "Snapdragon 7s Gen 2": { score: 70, tier: "mid" },
      "Snapdragon 6 Gen 1": { score: 60, tier: "mid" },
      "Snapdragon 695": { score: 55, tier: "mid" },
      "Snapdragon 680": { score: 50, tier: "mid" },
      "Dimensity 7300": { score: 70, tier: "mid" },
      "Dimensity 7200": { score: 68, tier: "mid" },
      "Dimensity 7050": { score: 65, tier: "mid" },
      "Dimensity 7025": { score: 62, tier: "mid" },
      "Dimensity 6300": { score: 55, tier: "mid" },
      "Mediatek Dimensity 7300": { score: 70, tier: "mid" },
      "Mediatek Dimensity 7300 (4 nm)": { score: 70, tier: "mid" },
      "Kirin T90A": { score: 65, tier: "mid" },

      // Budget
      "Helio G99": { score: 50, tier: "budget" },
      "Helio G96": { score: 48, tier: "budget" },
      "Helio G88": { score: 45, tier: "budget" },
      "Helio G85": { score: 40, tier: "budget" },
      "Helio G80": { score: 38, tier: "budget" },
      "Helio G35": { score: 30, tier: "budget" },
      "Snapdragon 480": { score: 45, tier: "budget" },
      "Snapdragon 460": { score: 35, tier: "budget" },
      "Unisoc T616": { score: 35, tier: "budget" },
      "Unisoc T612": { score: 32, tier: "budget" }
    },
    gpu: {
      // High-end GPUs
      "Adreno 750": { score: 100, tier: "flagship" },
      "Adreno 740": { score: 95, tier: "flagship" },
      "Adreno 730": { score: 90, tier: "flagship" },
      "Adreno 725": { score: 88, tier: "flagship" },
      "Adreno 720": { score: 85, tier: "flagship" },
      "Mali-G720 MC20": { score: 98, tier: "flagship" },
      "Mali-G720 MC12": { score: 93, tier: "flagship" },
      "Mali-G715 MC11": { score: 90, tier: "flagship" },
      "Mali-G710 MC10": { score: 87, tier: "flagship" },
      "Arm G1-Ultra": { score: 100, tier: "flagship" },
      "Immortalis-G720 MC12": { score: 97, tier: "flagship" },
      "Immortalis-G715": { score: 93, tier: "flagship" },
      "Xclipse 940": { score: 90, tier: "flagship" },
      // Mid-range GPUs
      "Adreno 710": { score: 75, tier: "upper-mid" },
      "Adreno 702": { score: 70, tier: "mid" },
      "Adreno 642L": { score: 65, tier: "mid" },
      "Adreno 619": { score: 55, tier: "mid" },
      "Mali-G610 MC6": { score: 73, tier: "upper-mid" },
      "Mali-G68 MC4": { score: 68, tier: "mid" },
      "Mali-G57 MC2": { score: 50, tier: "mid" },
      "Mali-G52 MC2": { score: 45, tier: "budget" },
      // Budget GPUs
      "PowerVR GE8320": { score: 35, tier: "budget" },
      "Mali-G57": { score: 48, tier: "budget" },
      "Mali-G52": { score: 42, tier: "budget" }
    },
    cpu: {
      // High-performance CPUs
      "Cortex-X4": { score: 100, tier: "flagship" },
      "Cortex-X3": { score: 95, tier: "flagship" },
      "Cortex-X2": { score: 90, tier: "flagship" },
      "Cortex-X1": { score: 85, tier: "flagship" },
      "Cortex-A720": { score: 88, tier: "flagship" },
      "Octa-core (1x4.21 GHz C1-Ultra & 3x3.5 GHz C1-Premium & 4x2.7 GHz C1-Pro)": { score: 100, tier: "flagship" },
      "Cortex-A715": { score: 82, tier: "upper-mid" },
      "Cortex-A710": { score: 78, tier: "upper-mid" },
      "Cortex-A78": { score: 75, tier: "upper-mid" },
      "Cortex-A76": { score: 70, tier: "mid" },
      "Cortex-A77": { score: 72, tier: "mid" },
      // Mid-range CPUs
      "Cortex-A520": { score: 65, tier: "mid" },
      "Cortex-A510": { score: 60, tier: "mid" },
      "Cortex-A75": { score: 65, tier: "mid" },
      "Cortex-A55": { score: 50, tier: "mid" },
      "Cortex-A73": { score: 58, tier: "mid" },
      // Budget CPUs
      "Cortex-A53": { score: 40, tier: "budget" },
      "Cortex-A35": { score: 30, tier: "budget" }
    },
    os: {
      "Android 16": { score: 100, updates: 8 },
      "Android 15": { score: 98, updates: 7 },
      "Android 14": { score: 93, updates: 6 },
      "Android 13": { score: 83, updates: 5 },
      "Android 12": { score: 73, updates: 4 },
      "Android 11": { score: 58, updates: 3 },
      "Android 10": { score: 43, updates: 2 },
      "MagicOS 10": { score: 100, updates: 6 },
      "HarmonyOS 4.2": { score: 90, updates: 5 },
      "HarmonyOS 4.0": { score: 85, updates: 4 },
      "ColorOS 15": { score: 95, updates: 5 },
      "ColorOS 14": { score: 90, updates: 4 },
      "MIUI 15": { score: 90, updates: 4 },
      "One UI 7": { score: 95, updates: 5 },
      "One UI 6.1": { score: 92, updates: 5 },
      "One UI 6": { score: 90, updates: 4 },
      "OxygenOS 15": { score: 93, updates: 5 },
      "OxygenOS 14": { score: 90, updates: 4 }
    },
    ram: {
      "2": 20,
      "3": 30,
      "4": 40,
      "6": 55,
      "8": 70,
      "12": 85,
      "16": 95,
      "18": 100,
      "24": 100
    },
    battery: {
      ranges: [
        { min: 0, max: 3000, score: 30 },
        { min: 3001, max: 4000, score: 50 },
        { min: 4001, max: 5000, score: 70 },
        { min: 5001, max: 6000, score: 85 },
        { min: 6001, max: 7000, score: 95 },
        { min: 7001, max: 15000, score: 100 }
      ]
    },
    charging: {
      ranges: [
        { min: 0, max: 18, score: 30 },
        { min: 19, max: 33, score: 50 },
        { min: 34, max: 67, score: 70 },
        { min: 68, max: 120, score: 85 },
        { min: 121, max: 200, score: 95 },
        { min: 201, max: 300, score: 100 }
      ]
    },
    display: {
      "LTPO AMOLED": 100,
      "LTPO OLED": 100,
      "Dynamic AMOLED 2X": 98,
      "Dynamic AMOLED": 95,
      "Super AMOLED": 92,
      "AMOLED": 90,
      "P-OLED": 88,
      "OLED": 88,
      "Fluid AMOLED": 95,
      "Super Retina XDR OLED": 98,
      "IPS LCD": 60,
      "LTPS IPS LCD": 65,
      "IPS": 58,
      "LCD": 50,
      "TFT LCD": 45,
      "TFT": 40
    },
    refreshRate: {
      "60": 50,
      "90": 70,
      "120": 85,
      "144": 95,
      "165": 100,
      "240": 100
    },
    camera: {
      ranges: [
        { min: 0, max: 12, score: 30 },
        { min: 13, max: 32, score: 50 },
        { min: 33, max: 48, score: 60 },
        { min: 49, max: 64, score: 70 },
        { min: 65, max: 108, score: 80 },
        { min: 109, max: 200, score: 90 },
        { min: 201, max: 250, score: 100 }
      ]
    },
    build: {
      ipRatings: {
        "IP69": 100,
        "IP68": 100,
        "IP67": 90,
        "IP66": 85,
        "IP65": 80,
        "IP64": 70,
        "IP54": 60,
        "IP53": 50,
        "IP52": 45,
        "none": 30
      },
      materials: {
        "Titanium": 100,
        "Ceramic": 95,
        "Gorilla Glass Victus 2": 92,
        "Gorilla Glass Victus": 90,
        "Glass": 85,
        "Aluminum": 75,
        "Metal": 70,
        "Polycarbonate": 55,
        "Plastic": 50
      }
    }
  },
  ios: {
    chipsets: {
      "Apple A18 Pro (3 nm)": { score: 100, tier: "flagship" },
      "Apple A18 Pro": { score: 100, tier: "flagship" },
      "A18 Pro": { score: 100, tier: "flagship" },
      "Apple A18": { score: 98, tier: "flagship" },
      "A18": { score: 98, tier: "flagship" },
      "Apple A17 Pro": { score: 97, tier: "flagship" },
      "A17 Pro": { score: 97, tier: "flagship" },
      "Apple A16 Bionic": { score: 95, tier: "flagship" },
      "A16 Bionic": { score: 95, tier: "flagship" },
      "Apple A15 Bionic": { score: 93, tier: "flagship" },
      "A15 Bionic": { score: 93, tier: "flagship" },
      "Apple A14 Bionic": { score: 90, tier: "flagship" },
      "A14 Bionic": { score: 90, tier: "flagship" }
    },
    gpu: {
      "Apple GPU (6-core graphics)": { score: 100, tier: "flagship" },
      "Apple GPU (6-core)": { score: 100, tier: "flagship" },
      "Apple GPU (5-core)": { score: 95, tier: "flagship" },
      "Apple GPU (4-core)": { score: 90, tier: "flagship" }
    },
    cpu: {
      "Hexa-core (2x4.05 GHz + 4x2.42 GHz)": { score: 100, tier: "flagship" },
      "Hexa-core (2x3.78 GHz + 4x2.11 GHz)": { score: 97, tier: "flagship" },
      "Hexa-core (2x3.46 GHz + 4x2.02 GHz)": { score: 95, tier: "flagship" },
      "Hexa-core": { score: 90, tier: "flagship" }
    },
    os: {
      "iOS 18.3.2": { score: 100, updates: 8 },
      "iOS 18.3": { score: 100, updates: 8 },
      "iOS 18": { score: 100, updates: 8 },
      "iOS 17": { score: 95, updates: 7 },
      "iOS 16": { score: 90, updates: 6 },
      "iOS 15": { score: 85, updates: 5 },
      "iOS 14": { score: 75, updates: 4 }
    },
    ram: {
      "4": 60,
      "6": 80,
      "8": 100,
      "12": 100
    },
    battery: {
      ranges: [
        { min: 0, max: 2500, score: 40 },
        { min: 2501, max: 3500, score: 70 },
        { min: 3501, max: 4500, score: 90 },
        { min: 4501, max: 6000, score: 100 }
      ]
    },
    charging: {
      ranges: [
        { min: 0, max: 20, score: 40 },
        { min: 21, max: 30, score: 70 },
        { min: 31, max: 45, score: 90 },
        { min: 46, max: 100, score: 100 }
      ]
    },
    display: {
      "Super Retina XDR OLED": 100,
      "Super Retina XDR": 100,
      "Retina XDR": 98,
      "LTPO Super Retina XDR OLED": 100,
      "OLED": 95,
      "Liquid Retina": 85,
      "Retina": 80
    },
    refreshRate: {
      "120": 100,
      "60": 70
    },
    camera: {
      ranges: [
        { min: 0, max: 12, score: 60 },
        { min: 13, max: 24, score: 80 },
        { min: 25, max: 48, score: 95 },
        { min: 49, max: 200, score: 100 }
      ]
    },
    build: {
      ipRatings: {
        "IP68": 100,
        "IP67": 90,
        "IP66": 85,
        "none": 40
      },
      materials: {
        "Titanium": 100,
        "Ceramic Shield": 98,
        "Glass": 90,
        "Aluminum": 85
      }
    }
  },
  // Tablet/Pad specific rules
  tablet: {
    chipsets: {
      // iPad chipsets
      "Apple M4": { score: 100, tier: "flagship" },
      "Apple M3": { score: 98, tier: "flagship" },
      "Apple M2": { score: 95, tier: "flagship" },
      "Apple M1": { score: 90, tier: "flagship" },
      "Apple A17 Pro": { score: 88, tier: "flagship" },
      "Apple A16 Bionic": { score: 85, tier: "flagship" },
      "Apple A15 Bionic": { score: 82, tier: "flagship" },
      "Apple A14 Bionic": { score: 78, tier: "flagship" },
      // Android tablet chipsets
      "Snapdragon 8 Gen 3 for Galaxy": { score: 98, tier: "flagship" },
      "Snapdragon 8 Gen 2 for Galaxy": { score: 95, tier: "flagship" },
      "Snapdragon 8 Gen 1": { score: 90, tier: "flagship" },
      "Dimensity 9300": { score: 97, tier: "flagship" },
      "Dimensity 9200": { score: 94, tier: "flagship" },
      "Dimensity 8300": { score: 80, tier: "upper-mid" },
      "Dimensity 8200": { score: 78, tier: "upper-mid" },
      "Snapdragon 870": { score: 82, tier: "flagship" },
      "Snapdragon 865": { score: 78, tier: "flagship" },
      // Mid-range tablets
      "Snapdragon 7 Gen 3": { score: 72, tier: "mid" },
      "Snapdragon 7+ Gen 2": { score: 75, tier: "upper-mid" },
      "Snapdragon 680": { score: 50, tier: "mid" },
      "Helio G99": { score: 50, tier: "mid" },
      "Helio G85": { score: 40, tier: "budget" },
      "Unisoc T616": { score: 35, tier: "budget" },
      "Unisoc T610": { score: 32, tier: "budget" }
    },
    gpu: {
      "Apple GPU (10-core)": { score: 100, tier: "flagship" },
      "Apple GPU (9-core)": { score: 98, tier: "flagship" },
      "Apple GPU (8-core)": { score: 95, tier: "flagship" },
      "Apple GPU (7-core)": { score: 90, tier: "flagship" },
      "Adreno 750": { score: 100, tier: "flagship" },
      "Adreno 740": { score: 95, tier: "flagship" },
      "Adreno 730": { score: 90, tier: "flagship" },
      "Adreno 660": { score: 85, tier: "flagship" },
      "Mali-G720 MC12": { score: 93, tier: "flagship" },
      "Mali-G715 MC11": { score: 90, tier: "flagship" },
      "Mali-G610 MC6": { score: 73, tier: "upper-mid" },
      "Mali-G57 MC2": { score: 50, tier: "mid" },
      "Mali-G52 MC2": { score: 45, tier: "budget" }
    },
    cpu: {
      "Apple M4 CPU": { score: 100, tier: "flagship" },
      "Apple M3 CPU": { score: 98, tier: "flagship" },
      "Apple M2 CPU": { score: 95, tier: "flagship" },
      "Apple M1 CPU": { score: 90, tier: "flagship" },
      "Cortex-X4": { score: 100, tier: "flagship" },
      "Cortex-X3": { score: 95, tier: "flagship" },
      "Cortex-X2": { score: 90, tier: "flagship" },
      "Cortex-A78": { score: 75, tier: "upper-mid" },
      "Cortex-A76": { score: 70, tier: "mid" },
      "Cortex-A55": { score: 50, tier: "mid" },
      "Cortex-A53": { score: 40, tier: "budget" }
    },
    os: {
      "iPadOS 18": { score: 100, updates: 8 },
      "iPadOS 17": { score: 95, updates: 7 },
      "iPadOS 16": { score: 90, updates: 6 },
      "iPadOS 15": { score: 85, updates: 5 },
      "Android 15": { score: 98, updates: 7 },
      "Android 14": { score: 93, updates: 6 },
      "Android 13": { score: 83, updates: 5 },
      "Android 12": { score: 73, updates: 4 },
      "One UI 6": { score: 90, updates: 4 },
      "MIUI Pad 15": { score: 88, updates: 4 },
      "HarmonyOS 4.0": { score: 85, updates: 4 }
    },
    ram: {
      "4": 35,
      "6": 50,
      "8": 70,
      "12": 85,
      "16": 95,
      "32": 100,
      "64": 100
    },
    battery: {
      ranges: [
        { min: 0, max: 5000, score: 30 },
        { min: 5001, max: 7000, score: 50 },
        { min: 7001, max: 9000, score: 70 },
        { min: 9001, max: 11000, score: 85 },
        { min: 11001, max: 15000, score: 100 }
      ]
    },
    charging: {
      ranges: [
        { min: 0, max: 18, score: 30 },
        { min: 19, max: 33, score: 50 },
        { min: 34, max: 67, score: 70 },
        { min: 68, max: 100, score: 85 },
        { min: 101, max: 150, score: 100 }
      ]
    },
    display: {
      "Liquid Retina XDR": 100,
      "Tandem OLED": 100,
      "Mini-LED": 98,
      "LTPO AMOLED": 100,
      "AMOLED": 90,
      "Super AMOLED": 92,
      "IPS LCD": 65,
      "TFT LCD": 50,
      "LCD": 55
    },
    refreshRate: {
      "60": 50,
      "90": 70,
      "120": 85,
      "144": 100
    },
    camera: {
      ranges: [
        { min: 0, max: 8, score: 40 },
        { min: 9, max: 12, score: 60 },
        { min: 13, max: 16, score: 75 },
        { min: 17, max: 50, score: 90 },
        { min: 51, max: 200, score: 100 }
      ]
    },
    build: {
      ipRatings: {
        "IP68": 100,
        "IP67": 90,
        "IP65": 80,
        "IP54": 60,
        "none": 40
      },
      materials: {
        "Titanium": 100,
        "Aluminum": 85,
        "Glass": 80,
        "Metal": 75,
        "Plastic": 50
      }
    }
  }
  };
}

// POST - Save default rules
export async function POST(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'benchmarkRules');

    const defaultRules = getDefaultRules();

    // Deactivate old rules
    await db.collection('benchmarkRules').updateMany(
      { isActive: true, type: 'scoring_rules' },
      { $set: { isActive: false } }
    );

    // Save new default rules
    const newRulesDoc = {
      type: 'scoring_rules',
      rules: defaultRules,
      isActive: true,
      version: defaultRules.version,
      generatedBy: 'default',
      aiModel: null,
      userInput: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: userData.userId
    };

    await db.collection('benchmarkRules').insertOne(newRulesDoc);

    // Update settings with last update time
    await db.collection('benchmarkSettings').updateOne(
      { type: 'ai_config' },
      { $set: { lastRulesUpdate: new Date() } },
      { upsert: true }
    );

    return NextResponse.json({
      success: true,
      data: {
        rules: defaultRules,
        message: 'Default rules loaded successfully'
      }
    });
  } catch (error) {
    console.error('POST default rules error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
