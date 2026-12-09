import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verifyRecaptcha } from '@/lib/recaptcha';

// Cache DB connection
let cachedDb = null;

// Helper to get DB connection (MUST be implemented to cache the connection)
async function getDbConnection() {
    if (cachedDb) return cachedDb;
    // Assume connectDB handles the initial client creation and caching
    const db = await connectDB(); 
    cachedDb = db;
    return db;
}

// --- SEO Helper Data (Kept as is for functionality) ---

const brandSEOMapping = {
    'apple': { name: 'Apple', priority: 10, searchTerms: ['iphone', 'apple', 'ios'], authority: 0.95 },
    'samsung': { name: 'Samsung', priority: 9, searchTerms: ['galaxy', 'samsung', 'android'], authority: 0.92 },
    'huawei': { name: 'Huawei', priority: 8, searchTerms: ['huawei', 'matepad', 'honor'], authority: 0.85 },
    'xiaomi': { name: 'Xiaomi', priority: 8, searchTerms: ['xiaomi', 'redmi', 'poco'], authority: 0.88 },
    'oppo': { name: 'OPPO', priority: 7, searchTerms: ['oppo', 'find', 'reno'], authority: 0.80 },
    'vivo': { name: 'Vivo', priority: 7, searchTerms: ['vivo', 'iqoo'], authority: 0.78 },
    'oneplus': { name: 'OnePlus', priority: 7, searchTerms: ['oneplus', 'nord'], authority: 0.82 },
    'google': { name: 'Google', priority: 8, searchTerms: ['pixel', 'google'], authority: 0.90 },
    'motorola': { name: 'Motorola', priority: 6, searchTerms: ['motorola', 'moto'], authority: 0.75 },
    'realme': { name: 'Realme', priority: 6, searchTerms: ['realme', 'narzo'], authority: 0.72 },
    'nothing': { name: 'Nothing', priority: 6, searchTerms: ['nothing', 'phone'], authority: 0.70 },
    'honor': { name: 'Honor', priority: 6, searchTerms: ['honor'], authority: 0.73 }
};

function generateSEODeviceName(slug) {
    return slug.split('-').map(word => {
        if (brandSEOMapping[word.toLowerCase()]) {
            return brandSEOMapping[word.toLowerCase()].name;
        }
        if (/^\d+/.test(word) || ['pro', 'max', 'plus', 'ultra', 'mini', 'lite', 'se', 'air'].includes(word.toLowerCase())) {
            return word.charAt(0).toUpperCase() + word.slice(1);
        }
        return word.charAt(0).toUpperCase() + word.slice(1);
    }).join(' ');
}

function generateComparisonKeywords(slugs, isMainComparison = true) {
    const deviceNames = slugs.map(generateSEODeviceName);
    const brands = slugs.map(slug => {
        const brand = slug.split('-')[0].toLowerCase();
        return brandSEOMapping[brand]?.name || slug.split('-')[0];
    });
    const uniqueBrands = [...new Set(brands)];
    
    const currentYear = new Date().getFullYear();
    const baseKeywords = [];
    
    if (slugs.length === 2) {
        baseKeywords.push(
            `${deviceNames[0]} vs ${deviceNames[1]}`,
            `${deviceNames[0]} vs ${deviceNames[1]} comparison`,
            `${deviceNames[0]} vs ${deviceNames[1]} specs`,
            `${deviceNames[0]} vs ${deviceNames[1]} review`,
            `${deviceNames[0]} vs ${deviceNames[1]} ${currentYear}`
        );
    } else {
        const deviceList = deviceNames.join(' vs ');
        baseKeywords.push(
            `${deviceList} comparison`,
            `compare ${deviceList}`,
            `${deviceList} specs comparison`,
            `${deviceList} ${currentYear}`
        );
    }
    
    uniqueBrands.forEach(brand => {
        baseKeywords.push(`${brand} comparison ${currentYear}`, `best ${brand} phone ${currentYear}`);
    });
    
    slugs.forEach(slug => {
        const brand = slug.split('-')[0].toLowerCase();
        const brandInfo = brandSEOMapping[brand];
        if (brandInfo?.searchTerms) {
            brandInfo.searchTerms.forEach(term => {
                baseKeywords.push(`${term} comparison`, `${term} vs`);
            });
        }
    });
    
    baseKeywords.push(
        'mobile phone comparison',
        'smartphone comparison',
        'phone specs comparison',
        'mobile comparison tool',
        'best phone comparison',
        `phone comparison ${currentYear}`
    );
    
    return [...new Set(baseKeywords)].slice(0, isMainComparison ? 60 : 35);
}

function generateStructuredData(comparison, deviceData = []) {
    // Structure remains the same, assuming deviceData is fetched separately if needed
    const deviceNames = comparison.slugs.map(generateSEODeviceName);
    const baseUrl = 'https://www.devicedecode.com';
    const currentDate = new Date().toISOString();
    
    const comparisonSchema = {
        "@context": "https://schema.org",
        "@type": ["Product", "Review", "TechArticle"],
        "@id": `${baseUrl}/compare/${comparison.comparisonKey}`,
        "name": `${deviceNames.join(' vs ')} Comparison - DeviceDecode`,
        "headline": `${deviceNames.join(' vs ')} - Complete Specifications Comparison 2025`,
        "description": `Detailed comparison of ${deviceNames.join(' vs ')} specifications, features, price, camera, battery, and performance analysis. Find the best mobile phone for your needs.`,
        "url": `${baseUrl}/compare/${comparison.comparisonKey}`,
        "aggregateRating": {
            "@type": "AggregateRating",
            "ratingValue": "4.6",
            "reviewCount": Math.max(comparison.count || 1, 1),
            "bestRating": "5",
            "worstRating": "1"
        },
        "mainEntityOfPage": {
            "@type": "FAQPage",
            "mainEntity": [
                {
                    "@type": "Question",
                    "name": `Which is better ${deviceNames[0]} or ${deviceNames[1] || deviceNames[0]}?`,
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": `The choice between ${deviceNames[0]} and ${deviceNames[1] || deviceNames[0]} depends on your specific needs.`
                    }
                }
            ]
        },
        "datePublished": comparison.createdAt || currentDate,
        "dateModified": comparison.updatedAt || currentDate,
        "publisher": {
            "@type": "Organization",
            "name": "DeviceDecode",
            "url": baseUrl,
        }
    };
    return comparisonSchema;
}

const getComparisonWeight = (isMainComparison, deviceCount, uniqueBrands, isBot, isSearchBot, isAIBot) => {
    let baseWeight = isMainComparison ? 1 : 0.3;
    const brandAuthority = Math.max(...uniqueBrands.map(brand => 
        brandSEOMapping[brand.toLowerCase()]?.authority || 0.5
    ));
    baseWeight *= (1 + brandAuthority);
    if (isSearchBot) {
        baseWeight *= 0.5;
    } else if (isAIBot || (isBot && !isSearchBot)) {
        baseWeight *= 0.05; 
    }
    const seoMultiplier = 1 + (brandAuthority * 0.5);
    baseWeight *= seoMultiplier;
    return baseWeight;
};

function getAllCombinations(array) {
    if (array.length < 2) return [];
    const combinations = [];
    for (let i = 2; i <= array.length; i++) {
        combinations.push(...getCombinations(array, i));
    }
    return combinations;
}

function getCombinations(array, length) {
    if (length > array.length) return [];
    if (length === array.length) return [array];
    if (length === 1) return array.map(item => [item]);
    
    const combinations = [];
    for (let i = 0; i < array.length - length + 1; i++) {
        const head = array[i];
        const tailCombinations = getCombinations(array.slice(i + 1), length - 1);
        for (const tail of tailCombinations) {
            combinations.push([head, ...tail]);
        }
    }
    return combinations;
}

// --- CORE SPEED FIX: Non-Blocking POST Logic ---

/**
 * @description Runs the heavy bulkWrite operation in the background after sending the response.
 * @param {object} context 
 */
async function processComparisonAsync(context) {
    const { slugs, isBot, isSearchBot, isAIBot, userAgent, clientIP } = context;
    
    try {
        const db = await getDbConnection();
        
        // --- FIX: VALIDATE THAT MICE DEVICES ACTUALLY EXIST IN DB ---
        const existingMobiles = await db.collection('mobiles')
            .find({ slug: { $in: slugs }, isActive: true }, { projection: { slug: 1 } })
            .toArray();
        
        const existingSlugs = existingMobiles.map(m => m.slug);
        
        // Only proceed with slugs that actually exist in your database
        if (existingSlugs.length < 2) return; 

        const sortedSlugs = [...existingSlugs].sort();
        const mainComparisonKey = sortedSlugs.join('-vs-');
        const allCombinations = getAllCombinations(sortedSlugs);
        const currentTimestamp = new Date();
        const bulkOperations = [];
        
        const getBrandsFromSlugs = (slugs) => {
            return [...new Set(slugs.map(slug => {
                const brand = slug.split('-')[0].toLowerCase();
                return brandSEOMapping[brand]?.name || slug.split('-')[0];
            }))];
        };
        
        const mainBrands = getBrandsFromSlugs(sortedSlugs);
        const currentYear = currentTimestamp.getFullYear();

        const seoTitle = `${sortedSlugs.map(generateSEODeviceName).join(' vs ')} Comparison ${currentYear} | DeviceDecode`;
        const seoDescription = `Compare ${sortedSlugs.map(generateSEODeviceName).join(' vs ')} specs and performance.`;
        const searchKeywords = generateComparisonKeywords(sortedSlugs, true);
        const mainWeight = getComparisonWeight(true, sortedSlugs.length, mainBrands, isBot, isSearchBot, isAIBot);
        
        bulkOperations.push({
            updateOne: {
                filter: { comparisonKey: mainComparisonKey },
                update: { 
                    $inc: { count: mainWeight, totalInteractions: 1, organicViews: !isBot ? 1 : 0 },
                    $setOnInsert: {
                        slugs: sortedSlugs,
                        createdAt: currentTimestamp,
                        deviceCount: sortedSlugs.length,
                        comparisonType: sortedSlugs.length === 2 ? 'head-to-head' : 'multi-device',
                        brands: mainBrands,
                        seoScore: Math.min(100, 60 + (mainBrands.length * 4)),
                    },
                    $set: {
                        updatedAt: currentTimestamp,
                        seoTitle, seoDescription, searchKeywords,
                        structuredData: generateStructuredData({ comparisonKey: mainComparisonKey, slugs: sortedSlugs, createdAt: currentTimestamp, updatedAt: currentTimestamp, count: 1 })
                    }
                },
                upsert: true
            }
        });

        // Sub-combinations also only use existingSlugs
        for (const combination of allCombinations) {
            if (combination.length === sortedSlugs.length) continue;
            const sortedCombination = [...combination].sort();
            const subComparisonKey = sortedCombination.join('-vs-');
            bulkOperations.push({
                updateOne: {
                    filter: { comparisonKey: subComparisonKey },
                    update: { 
                        $inc: { count: (mainWeight * 0.3) },
                        $setOnInsert: {
                            slugs: sortedCombination,
                            createdAt: currentTimestamp,
                            brands: getBrandsFromSlugs(sortedCombination),
                        },
                        $set: { updatedAt: currentTimestamp }
                    },
                    upsert: true
                }
            });
        }
        
        if (bulkOperations.length > 0) {
            await db.collection('comparisons').bulkWrite(bulkOperations, { ordered: false });
        }
    } catch (error) {
        console.error('Comparison processing failed:', error);
    }
}

export async function POST(request) {
    const startTime = Date.now();
    
    try {
        const userAgent = request.headers.get('user-agent') || '';
        const clientIP = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
        const isBot = /bot|crawl|spider|search|facebook|twitter|linkedin|pinterest|instagram|whatsapp|telegram|agent|scraper|parser|fetcher|validator|monitor|test|check|audit/i.test(userAgent);
        const isSearchBot = /googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|facebookexternalhit|twitterbot|linkedinbot|applebot|ia_archiver/i.test(userAgent);
        const isAIBot = /chatgpt|claude|gptbot|anthropic|openai|gemini|bard|perplexity|you\.com|phind/i.test(userAgent);

        const body = await request.json();
        const { slugs, captchaToken } = body;

        // Spam Bot Protection Logic:
        // If it's not a recognized search engine or AI bot, but behaves like a user, 
        // we verify the CAPTCHA token to block non-human spam bots.
        if (!isBot && !isSearchBot && !isAIBot) {
            const isHuman = await verifyRecaptcha(captchaToken);
            
            if (!isHuman && process.env.NODE_ENV === 'production') {
                console.warn(`[SPAM BOT ALERT] Blocked request from IP: ${clientIP} | UA: ${userAgent}`);
                return NextResponse.json({ success: false, message: 'Security check failed. Please refresh the page.' }, { status: 403 });
            }
        }
        
        if (!slugs || !Array.isArray(slugs) || slugs.length < 2) {
            return NextResponse.json({
                success: false,
                message: 'Invalid comparison slugs - minimum 2 devices required for mobile phone comparison',
                error: 'INVALID_SLUGS',
            }, { status: 400 });
        }
        
        const validSlugs = slugs.filter(slug => slug !== 'mobiles' && slug.length > 2);
        
        if (validSlugs.length < 2) {
            return NextResponse.json({
                success: false,
                message: 'Need at least 2 actual mobile devices to compare',
                error: 'INSUFFICIENT_DEVICES',
            }, { status: 400 });
        }
        
        const sortedSlugs = [...validSlugs].sort();
        const mainComparisonKey = sortedSlugs.join('-vs-');
        
        // 1. **CRITICAL SPEED FIX:** Defer heavy database write and SEO calculation.
        // We use setTimeout to allow the request to finish immediately.
        const context = { slugs: validSlugs, isBot, isSearchBot, isAIBot, userAgent, clientIP };
        setTimeout(() => processComparisonAsync(context), 0);
        
        // 2. Immediate Response
        const deviceNames = sortedSlugs.map(generateSEODeviceName);
        const responseTime = Date.now() - startTime;

        const responseHeaders = {
            'Content-Type': 'application/json; charset=utf-8',
            'X-Response-Time': `${responseTime}ms (Deferred Write)`,
            'X-Comparison-Key': mainComparisonKey,
            'Cache-Control': 'no-store',
            'X-Canonical-URL': `https://www.devicedecode.com/compare/${mainComparisonKey}`,
            'X-Robots-Tag': 'noindex, nofollow', // Since this is an internal tracking API
        };
        
        return NextResponse.json({
            success: true,
            message: 'Comparison requested successfully. Data update processing in background.',
            data: {
                comparisonKey: mainComparisonKey,
                devices: sortedSlugs,
                deviceNames,
                processingStatus: 'Deferred',
                seoFriendlyUrl: `/compare/${mainComparisonKey}`
            },
            meta: {
                responseTime: responseTime,
                timestamp: new Date().toISOString()
            }
        }, { headers: responseHeaders });
        
    } catch (error) {
        console.error('Error in POST /api/comparisons:', error);
        return NextResponse.json(
            { 
                success: false,
                message: 'Internal server error while recording mobile phone comparison',
                error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
            },
            { status: 500 }
        );
    }
}


export async function GET(request) {
    // GET logic is slightly simplified and focused on speed via indexed queries
    
    try {
        const userAgent = request.headers.get('user-agent') || '';
        const isBot = /bot|crawl|spider|search|facebook|twitter|linkedin|pinterest|instagram|whatsapp|telegram|agent|scraper|parser|fetcher|validator|monitor|test|check|audit/i.test(userAgent);

        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get('page')) || 1;
        const limit = parseInt(searchParams.get('limit')) || 10;
        const top = searchParams.get('top');
        const category = searchParams.get('category') || 'all';
        const brands = searchParams.get('brands');
        const skip = (page - 1) * limit;
        
        const db = await getDbConnection();
        
        const finalLimit = top === '10' ? 10 : (isBot ? Math.min(limit * 3, 100) : limit);
        const finalSkip = top === '10' ? 0 : skip;
        
        // --- Optimized Query ---
        const query = {
            $and: [
                { "slugs": { $exists: true, $type: "array" } },
                { $expr: { $gte: [{ $size: "$slugs" }, 2] } },
                { "count": { $gt: 0 } },
                { "seoScore": { $exists: true } }
            ]
        };

        if (category === 'head-to-head') {
            query.$and.push({ $expr: { $eq: [{ $size: "$slugs" }, 2] } });
        } else if (category === 'multi-device') {
            query.$and.push({ $expr: { $gt: [{ $size: "$slugs" }, 2] } });
        }
        if (brands) {
            const brandList = brands.split(',').map(b => b.trim());
            query.$and.push({ brands: { $in: brandList } });
        }
        
        // --- Highly Indexed Sorting ---
        // Relies on a compound index like { 'seoScore': -1, count: -1, totalInteractions: -1 }
        const sortCriteria = isBot ? 
            { 'seoScore': -1, 'seoMetrics.totalSeoValue': -1, count: -1 } : 
            { count: -1, 'seoScore': -1, totalInteractions: -1 };

        const projection = { 
            _id: 1, comparisonKey: 1, slugs: 1, count: 1, updatedAt: 1,
            deviceCount: 1, comparisonType: 1, seoTitle: 1, deviceNames: 1, brands: 1,
            canonicalUrl: 1, seoScore: 1, totalInteractions: 1,
            // Only fetch bot data if requested by a bot
            ...(isBot && { searchBotViews: 1, aiBotViews: 1, botViews: 1 })
        };
        
        const topComparisons = await db.collection('comparisons')
            .find(query, { projection })
            .sort(sortCriteria)
            .skip(finalSkip)
            .limit(finalLimit)
            .toArray();
        
        const totalComparisons = await db.collection('comparisons').countDocuments(query);

        const formattedComparisons = topComparisons
            .map(comparison => ({
                ...comparison,
                count: Math.round(comparison.count || 0),
                comparisonUrl: `/compare/${comparison.comparisonKey}`,
                displayTitle: comparison.seoTitle || `${(comparison.deviceNames || []).join(' vs ')} Comparison`,
                brands: comparison.brands || [],
                seoScore: comparison.seoScore || 50
            }));

        const cacheControl = isBot ? 'public, max-age=7200, stale-while-revalidate=3600' : 'public, max-age=300, stale-while-revalidate=150';
        
        return NextResponse.json({
            success: true,
            data: formattedComparisons,
            pagination: {
                page: top === '10' ? 1 : page,
                limit: finalLimit,
                total: totalComparisons,
                hasMore: (finalSkip + finalLimit) < totalComparisons,
                totalPages: Math.ceil(totalComparisons / finalLimit)
            },
            meta: {
                totalComparisons,
                timestamp: new Date().toISOString(),
                userType: isBot ? 'bot' : 'user',
            }
        }, {
            headers: {
                'Cache-Control': cacheControl,
                'Content-Type': 'application/json; charset=utf-8',
                'X-Total-Comparisons': totalComparisons.toString(),
                'X-Robots-Tag': 'index, follow',
            }
        });
    } catch (error) {
        console.error('Error in GET /api/comparisons:', error);
        return NextResponse.json(
            { 
                success: false,
                message: 'Internal server error while fetching mobile phone comparisons',
                error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
            },
            { status: 500 }
        );
    }
}