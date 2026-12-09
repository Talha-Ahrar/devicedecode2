// app/api/dashboard/benchmark/generate-rules/route.js
// API for AI-powered benchmark rule generation using Google Gemini
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';

async function verifyToken(request) {
  const token = request.cookies.get('token')?.value;
  if (!token) return null;

  try {
    const decoded = verify(token, process.env.JWT_SECRET);
    return { userId: decoded.userId, email: decoded.email };
  } catch (error) {
    return null;
  }
}

// Call Gemini API
async function callGemini(apiKey, prompt) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 8192
        }
      })
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'Gemini API error');
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

// Parse Gemini response to extract JSON
function parseGeminiResponse(text) {
  // Try to find JSON in the response
  const jsonMatch = text.match(/```json\n?([\s\S]*?)\n?```/) || text.match(/\{[\s\S]*\}/);

  if (jsonMatch) {
    try {
      const jsonStr = jsonMatch[1] || jsonMatch[0];
      return JSON.parse(jsonStr);
    } catch (e) {
      console.error('JSON parse error:', e);
    }
  }

  // Try parsing the entire response as JSON
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Error('Failed to parse AI response as JSON');
  }
}

// POST - Generate rules with AI
export async function POST(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action, prompt, category, geminiApiKey, count = 50 } = body;

    return NextResponse.json({
      success: false,
      error: 'AI rule generation is disabled. Add component names and scores manually in Benchmark Rules.',
      code: 'AI_GENERATION_DISABLED'
    }, { status: 410 });

    if (!geminiApiKey) {
      return NextResponse.json({
        success: false,
        error: 'Gemini API key required'
      }, { status: 400 });
    }

    const db = await connectDB();

    // Generate rules from custom prompt
    if (action === 'generate_from_prompt') {
      if (!prompt) {
        return NextResponse.json({
          success: false,
          error: 'Prompt is required'
        }, { status: 400 });
      }

      const systemPrompt = `You are a mobile device benchmark expert. Generate benchmark scoring rules based on the user's request.

IMPORTANT: Return ONLY valid JSON in this exact format:
{
  "category": "chipsets|cpus|gpus|displays|chargers",
  "items": {
    "item_name_lowercase": { "score": 0-100, "tier": "flagship|upper-mid|mid|budget" },
    ...
  }
}

Scoring guidelines:
- Flagship (score 85-100): Top-tier, latest generation, best performance
- Upper-mid (score 70-84): Good performance, previous flagship or current upper-mid
- Mid (score 50-69): Decent performance, mainstream devices
- Budget (score 20-49): Entry-level, basic performance

User request: ${prompt}`;

      const aiResponse = await callGemini(geminiApiKey, systemPrompt);
      const parsed = parseGeminiResponse(aiResponse);

      return NextResponse.json({
        success: true,
        data: {
          category: parsed.category,
          items: parsed.items,
          rawResponse: aiResponse
        }
      });
    }

    // Generate comprehensive list for a category
    if (action === 'generate_category') {
      if (!category) {
        return NextResponse.json({
          success: false,
          error: 'Category is required'
        }, { status: 400 });
      }

      let categoryPrompt = '';

      switch (category) {
        case 'chipsets':
          categoryPrompt = `Generate a comprehensive list of ${count}+ mobile chipsets/SoCs with benchmark scores.

Include ALL of these:
1. Qualcomm Snapdragon: 8 Elite, 8 Gen 3/2/1, 8+ Gen 1, 888/888+, 870, 865/865+, 860, 855/855+, 845, 835, 7+ Gen 3/2, 7 Gen 3/2/1, 7s Gen 2, 778G/778G+, 780G, 768G, 765G/765, 750G, 732G, 720G, 6 Gen 3/1, 695, 690, 685, 680, 678, 675, 665, 662, 660, 636, 632, 630, 4 Gen 2/1, 480+/480, 460, 450, 439, 435, 430, 425
2. MediaTek Dimensity: 9400, 9300+/9300, 9200+/9200, 9000+/9000, 8400, 8300, 8250, 8200, 8100, 8050, 8020, 7300, 7200, 7050, 7030, 7025, 6300, 6100+, 6080, 6020, 1300, 1200, 1100, 1080, 1000+/1000, 930, 920, 900, 820, 810, 800, 720, 700
3. MediaTek Helio: G99, G96, G95, G90T, G90, G88, G85, G80, G70, G37, G35, G25, P99, P95, P90, P70, P65, P60, P35, P25, P22, P20, P18, P10, A25, A22
4. Apple: A18 Pro, A18, A17 Pro, A16, A15, A14, A13, A12, A11, A10, M4, M3 Pro, M3, M2 Pro, M2, M1 Pro, M1
5. Samsung Exynos: 2500, 2400, 2200, 2100, 1480, 1380, 1330, 1280, 1080, 990, 980, 9820, 9810, 9610, 9611, 850, 7904, 7885, 7884, 7420
6. Google Tensor: G4, G3, G2, G1
7. Huawei Kirin: 9010, 9000s, 9000, 990, 985, 980, 970, 960, 950, 820, 810, 710, 659, 658
8. Unisoc: T820, T770, T760, T750, T740, T700, T618, T616, T612, T610, T606, T603, SC9863A

Return JSON format:
{
  "category": "chipsets",
  "items": {
    "snapdragon 8 elite": { "score": 100, "tier": "flagship" },
    ...
  }
}`;
          break;

        case 'cpus':
          categoryPrompt = `Generate a comprehensive list of ${count}+ mobile CPU cores/configurations with benchmark scores.

Include ALL of these:
1. ARM Cortex-X series: X4, X3, X2, X1
2. ARM Cortex-A Performance: A720, A715, A710, A78, A77, A76, A75, A73, A72
3. ARM Cortex-A Efficiency: A520, A510, A55, A53, A35
4. Apple Custom Cores: Performance cores (P-core), Efficiency cores (E-core) for A18/A17/A16/A15/A14/A13/A12 chips
5. Qualcomm Kryo: 795, 790, 785, 780, 770, 680, 670, 660, 585, 580, 570, 560, 485, 470, 465, 460, 385, 360, 280, 265, 260
6. Samsung Exynos Cores: M5, M4, M3, M2, M1
7. CPU Configurations: Octa-core, Hexa-core, Quad-core, Dual-core
8. Clock Speeds: 3.5GHz down to 1.4GHz (in 0.1GHz increments)

Return JSON format:
{
  "category": "cpus",
  "items": {
    "cortex-x4": { "score": 100, "tier": "flagship" },
    ...
  }
}`;
          break;

        case 'gpus':
          categoryPrompt = `Generate a comprehensive list of ${count}+ mobile GPUs with benchmark scores.

Include ALL of these:
1. Qualcomm Adreno: 830, 750, 740, 735, 730, 725, 720, 710, 660, 650, 644, 642, 640, 620, 619, 618, 616, 612, 610, 509, 506, 505, 504, 512, 508
2. ARM Mali: G925, G720, G715, G710, G615, G610, G78, G77, G76, G72, G71, G68, G57, G52, G51, G31
3. Apple GPU: 6-core, 5-core, 4-core, 3-core (for various A-series chips)
4. PowerVR: BXM-8-256, GE8320, GE8322, GM9446, Series 8XE
5. Imagination: IMG BXM, IMG AXM, IMG CXT
6. Xclipse: 940, 920 (Samsung)

Return JSON format:
{
  "category": "gpus",
  "items": {
    "adreno 830": { "score": 100, "tier": "flagship" },
    ...
  }
}`;
          break;

        case 'displays':
          categoryPrompt = `Generate a comprehensive list of ${count}+ mobile display technologies with benchmark scores.

Include ALL of these:
1. Premium OLED: LTPO AMOLED, LTPO OLED, Dynamic AMOLED 2X, Dynamic AMOLED, Super AMOLED Plus, Super AMOLED, AMOLED, OLED, P-OLED, Flexible AMOLED
2. Apple Displays: Super Retina XDR, Liquid Retina XDR, Liquid Retina, ProMotion, Retina
3. LCD Technologies: LTPS LCD, IPS LCD, PLS LCD, S-LCD, TFT LCD, TFT, LCD
4. Special Types: Mini-LED, Micro-LED, E-Ink
5. Refresh Rates: 165Hz, 144Hz, 120Hz, 90Hz, 60Hz, 48Hz
6. Resolution Classes: 4K, QHD+, QHD, FHD+, FHD, HD+, HD
7. HDR Types: HDR10+, HDR10, Dolby Vision, HLG

Return JSON format:
{
  "category": "displays",
  "items": {
    "ltpo amoled": { "score": 100, "tier": "flagship" },
    ...
  }
}`;
          break;

        case 'chargers':
          categoryPrompt = `Generate a comprehensive list of ${count}+ mobile charging technologies with benchmark scores.

Include ALL of these:
1. Wired Charging Powers: 300W, 280W, 240W, 200W, 180W, 150W, 140W, 125W, 120W, 100W, 90W, 80W, 67W, 65W, 55W, 50W, 45W, 40W, 33W, 30W, 27W, 25W, 20W, 18W, 15W, 10W, 7.5W, 5W
2. Wireless Charging: 50W wireless, 30W wireless, 15W wireless, 10W wireless, 7.5W wireless, 5W wireless
3. Proprietary Technologies: SuperVOOC, VOOC, Warp Charge, Dash Charge, Flash Charge, TurboPower, Adaptive Fast Charging, Super Fast Charging 2.0, Super Fast Charging
4. Universal Standards: Quick Charge 5.0, Quick Charge 4.0+, Quick Charge 4.0, Quick Charge 3.0, Quick Charge 2.0, USB Power Delivery 3.1, USB Power Delivery 3.0, USB Power Delivery 2.0
5. Apple: MagSafe 15W, MagSafe 7.5W
6. Reverse Wireless Charging: Battery Share, Wireless PowerShare, Reverse Charging

Return JSON format:
{
  "category": "chargers",
  "items": {
    "300w": { "score": 100, "tier": "flagship" },
    ...
  }
}`;
          break;

        default:
          return NextResponse.json({
            success: false,
            error: 'Invalid category'
          }, { status: 400 });
      }

      const aiResponse = await callGemini(geminiApiKey, categoryPrompt);
      const parsed = parseGeminiResponse(aiResponse);

      return NextResponse.json({
        success: true,
        data: {
          category: parsed.category || category,
          items: parsed.items,
          count: Object.keys(parsed.items || {}).length,
          rawResponse: aiResponse
        }
      });
    }

    // Merge AI-generated rules into existing rules
    if (action === 'merge_rules') {
      const { category: targetCategory, items, overwrite = false } = body;

      if (!targetCategory || !items) {
        return NextResponse.json({
          success: false,
          error: 'Category and items required'
        }, { status: 400 });
      }

      // Get active rules
      const activeRules = await db.collection('benchmarkRules')
        .findOne({ isActive: true, type: 'scoring_rules' });

      if (!activeRules) {
        return NextResponse.json({
          success: false,
          error: 'No active rules found. Initialize rules first.'
        }, { status: 400 });
      }

      const updatedRules = { ...activeRules.rules };
      if (!updatedRules[targetCategory]) {
        updatedRules[targetCategory] = {};
      }

      let added = 0;
      let updated = 0;
      let skipped = 0;

      for (const [name, data] of Object.entries(items)) {
        const normalizedName = name.toLowerCase().trim();

        if (updatedRules[targetCategory][normalizedName]) {
          if (overwrite) {
            updatedRules[targetCategory][normalizedName] = {
              score: data.score,
              tier: data.tier,
              updatedAt: new Date().toISOString(),
              updatedBy: 'AI Generator'
            };
            updated++;
          } else {
            skipped++;
          }
        } else {
          updatedRules[targetCategory][normalizedName] = {
            score: data.score,
            tier: data.tier,
            addedAt: new Date().toISOString(),
            addedBy: 'AI Generator'
          };
          added++;
        }
      }

      // Update rules in database
      await db.collection('benchmarkRules').updateOne(
        { _id: activeRules._id },
        {
          $set: {
            rules: updatedRules,
            updatedAt: new Date(),
            updatedBy: userData.userId,
            version: `${new Date().toISOString().split('T')[0]}-${Date.now()}`
          }
        }
      );

      return NextResponse.json({
        success: true,
        message: `Merged ${added} new, updated ${updated}, skipped ${skipped} existing`,
        data: { added, updated, skipped }
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('POST generate-rules error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// GET - Get preset prompts
export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // Return preset prompts for common use cases
    const presetPrompts = [
      {
        id: 'snapdragon_2024',
        label: 'All Snapdragon Chipsets (2024)',
        category: 'chipsets',
        prompt: 'Generate all Qualcomm Snapdragon chipsets from 2020-2024 including 8 Gen series, 7 Gen series, 6 Gen series, 4 Gen series, and all 800/700/600/400 series with accurate benchmark scores.'
      },
      {
        id: 'dimensity_all',
        label: 'All Dimensity Chipsets',
        category: 'chipsets',
        prompt: 'Generate all MediaTek Dimensity chipsets (9000, 8000, 7000, 6000, 1000 series) with benchmark scores.'
      },
      {
        id: 'helio_all',
        label: 'All Helio Chipsets',
        category: 'chipsets',
        prompt: 'Generate all MediaTek Helio chipsets (G series, P series, A series) with benchmark scores.'
      },
      {
        id: 'apple_all',
        label: 'All Apple Chips',
        category: 'chipsets',
        prompt: 'Generate all Apple A-series (A7 to A18) and M-series (M1 to M4) chips with benchmark scores.'
      },
      {
        id: 'exynos_all',
        label: 'All Exynos Chipsets',
        category: 'chipsets',
        prompt: 'Generate all Samsung Exynos chipsets (2xxx, 1xxx, 9xxx, 8xxx, 7xxx series) with benchmark scores.'
      },
      {
        id: 'adreno_all',
        label: 'All Adreno GPUs',
        category: 'gpus',
        prompt: 'Generate all Qualcomm Adreno GPUs (800, 700, 600, 500, 400 series) with benchmark scores.'
      },
      {
        id: 'mali_all',
        label: 'All Mali GPUs',
        category: 'gpus',
        prompt: 'Generate all ARM Mali GPUs (G-series, T-series) with benchmark scores.'
      },
      {
        id: 'cortex_all',
        label: 'All ARM Cortex Cores',
        category: 'cpus',
        prompt: 'Generate all ARM Cortex CPU cores (X series, A7xx, A5xx, A78-A53) with benchmark scores.'
      },
      {
        id: 'kryo_all',
        label: 'All Kryo Cores',
        category: 'cpus',
        prompt: 'Generate all Qualcomm Kryo CPU cores (795 down to 260) with benchmark scores.'
      },
      {
        id: 'fast_charging',
        label: 'All Fast Charging Technologies',
        category: 'chargers',
        prompt: 'Generate all fast charging technologies and wattages (5W to 300W, VOOC, Warp, Quick Charge, etc.) with scores.'
      },
      {
        id: 'display_tech',
        label: 'All Display Technologies',
        category: 'displays',
        prompt: 'Generate all mobile display technologies (LTPO, AMOLED, LCD variants, refresh rates) with benchmark scores.'
      }
    ];

    return NextResponse.json({
      success: true,
      data: { presetPrompts }
    });
  } catch (error) {
    console.error('GET generate-rules error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
