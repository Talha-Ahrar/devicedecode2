import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';

// ✅ IN-MEMORY CACHE: Stores results for 5 minutes
// Prevents database hits for common searches like "Samsung", "iPhone"
const searchCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; 

export async function POST(request) {
    const startTime = Date.now();

    try {
        const body = await request.json();
        const rawQuery = body.query || '';
        const query = rawQuery.trim();
        
        if (!query || query.length < 2) {
            return NextResponse.json({ success: false, results: [] });
        }

        // 1. Cache Hit Check
        const cacheKey = query.toLowerCase();
        if (searchCache.has(cacheKey)) {
            const cachedData = searchCache.get(cacheKey);
            // Check if cache is still valid
            if (Date.now() - cachedData.timestamp < CACHE_TTL) {
                return NextResponse.json({
                    success: true,
                    results: cachedData.results,
                    meta: { cached: true, time: Date.now() - startTime }
                });
            } else {
                searchCache.delete(cacheKey); // Expired
            }
        }

        const db = await connectDB();
        const collection = db.collection('mobiles');

        let results = [];
        
        // --- STRATEGY 1: Atlas Search (Fastest) ---
        try {
            const queryNoSpaces = query.replace(/\s+/g, '');
            const atlasPipeline = [
                {
                    $search: {
                        index: "default", 
                        compound: {
                            should: [
                                {
                                    autocomplete: {
                                        query: query,
                                        path: "model",
                                        fuzzy: { maxEdits: 1, prefixLength: 1 },
                                        score: { boost: { value: 3 } }
                                    }
                                },
                                {
                                    autocomplete: {
                                        query: query,
                                        path: "brand",
                                        fuzzy: { maxEdits: 1, prefixLength: 1 },
                                        score: { boost: { value: 3 } }
                                    }
                                },
                                {
                                    text: {
                                        query: [query, queryNoSpaces],
                                        path: "slug",
                                        score: { boost: { value: 4 } }
                                    }
                                }
                            ],
                            minimumShouldMatch: 1
                        }
                    }
                },
                { $match: { isActive: true } },
                { $limit: 20 },
                {
                    $project: {
                        brand: 1, model: 1, slug: 1, headerImage: 1,
                        ramStorage: { $slice: ["$ramStorage", 1] },
                        displayName: { $concat: ["$brand", " ", "$model"] }
                    }
                }
            ];
            
            results = await collection.aggregate(atlasPipeline).toArray();
            
        } catch (atlasError) {
            console.warn("Atlas Search skipped/failed. Using Regex fallback.");
        }

        if (results.length === 0) {
            // --- STRATEGY 2: Fallback Regex (Safety Net) ---
            // Every word must match brand, model or slug, so "vivo x500" finds "Vivo X500 Pro"
            const tokens = query.split(/[\s-]+/).filter(Boolean).slice(0, 6);
            const tokenFilters = tokens.map(token => {
                const regex = new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
                return { $or: [{ brand: regex }, { model: regex }, { slug: regex }] };
            });

            results = await collection.find({
                isActive: true,
                $and: tokenFilters
            })
            .project({
                brand: 1, model: 1, slug: 1, headerImage: 1,
                ramStorage: { $slice: ["$ramStorage", 1] },
                displayName: { $concat: ["$brand", " ", "$model"] }
            })
            .limit(15)
            .toArray();
        }

        // 2. Group Results by Brand
        const groupedResults = results.reduce((acc, item) => {
            if (!acc[item.brand]) {
                acc[item.brand] = { brand: item.brand, models: [] };
            }
            acc[item.brand].models.push({
                slug: item.slug,
                headerImage: item.headerImage || null,
                ramStorage: item.ramStorage || [],
                displayName: item.displayName || `${item.brand} ${item.model}`,
            });
            return acc;
        }, {});

        const transformedResults = Object.values(groupedResults);

        // 3. Save to Cache
        searchCache.set(cacheKey, { results: transformedResults, timestamp: Date.now() });

        return NextResponse.json({
            success: true,
            results: transformedResults,
            meta: { time: Date.now() - startTime }
        });

    } catch (error) {
        console.error("Search API Error:", error);
        return NextResponse.json({ 
            success: false, 
            message: "Search failed",
            results: [] 
        }, { status: 500 });
    }
}