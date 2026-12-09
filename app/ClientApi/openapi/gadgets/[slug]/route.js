import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

// --- Simple in-memory cache ---
class GadgetCache {
  constructor(maxSize = 500, ttl = 30 * 60 * 1000) {
    this.cache = new Map();
    this.maxSize = maxSize;
    this.ttl = ttl;
  }

  get(key) {
    const item = this.cache.get(key);
    if (!item) return null;
    if (Date.now() - item.timestamp > this.ttl) {
      this.cache.delete(key);
      return null;
    }
    return item.data;
  }

  set(key, data) {
    try {
      if (this.cache.size >= this.maxSize) {
        const oldestKey = this.cache.keys().next().value;
        this.cache.delete(oldestKey);
      }
      this.cache.set(key, { data, timestamp: Date.now() });
    } catch (e) {
      console.warn('Cache set failed:', e);
    }
  }

  delete(key) { this.cache.delete(key); }

  cleanup() {
    const now = Date.now();
    for (const [key, item] of this.cache.entries()) {
      if (now - item.timestamp > this.ttl) this.cache.delete(key);
    }
  }
}

const gadgetCache = new GadgetCache();

// --- Async View Counting ---
async function updateViewCountAsync(slug) {
  try {
    const db = await connectDB();
    if (!db) return;

    await db.collection('gadgets').updateOne(
      { slug },
      { $inc: { views: 1 } }
    );

    gadgetCache.delete(`gadget:${slug}`);
  } catch (err) {
    console.error('Error updating gadget view:', err.message);
  }
}

// --- GET Handler ---
export async function GET(request, { params }) {
  try {
    const { slug } = await params;

    if (!slug) {
      return NextResponse.json({ message: 'Invalid slug' }, { status: 400 });
    }

    const cacheKey = `gadget:${slug}`;
    const cachedData = gadgetCache.get(cacheKey);
    
    const { searchParams } = new URL(request.url);
    const skipViewCount = searchParams.get('skipViewCount') === 'true';
    const incrementView = searchParams.get('incrementView') === 'true';

    // Return Cached Data if available
    if (cachedData) {
      if (incrementView && !skipViewCount) setImmediate(() => updateViewCountAsync(slug));
      return NextResponse.json(cachedData, {
        status: 200,
        headers: {
          'Cache-Control': 'public, max-age=1800, s-maxage=3600',
          'X-Cache': 'HIT'
        }
      });
    }

    const db = await connectDB();
    const gadget = await db.collection('gadgets').findOne({ slug, isActive: true });

    if (!gadget) {
      return NextResponse.json({ message: 'Gadget not found' }, { status: 404 });
    }

    // 🚀 PERFORMANCE FIX: Strip Base64 Images
    // This reduces JSON size from 2MB+ to <5KB
    if (gadget.headerImage && gadget.headerImage.startsWith('data:image/')) {
        gadget.headerImage = `/api/gadget-image/${slug}`;
    }
    // Also check legacy/fallback image field
    if (gadget.image && gadget.image.startsWith('data:image/')) {
        gadget.image = `/api/gadget-image/${slug}`;
    }

    // ✅ FIXED: Resolve Category Name (Strict ObjectId Conversion)
    let categoryName = 'Uncategorized';
    if (gadget.contentType) {
        try {
            // Force conversion to ObjectId since your DB uses them
            const catId = new ObjectId(gadget.contentType);
            const category = await db.collection('gadgetcategories').findOne({ _id: catId });
            
            if (category) {
                categoryName = category.name;
            }
        } catch (e) {
             // Fallback: If contentType was a string ID that failed conversion (rare)
             const fallbackCat = await db.collection('gadgetcategories').findOne({ _id: gadget.contentType });
             if (fallbackCat) categoryName = fallbackCat.name;
        }
    }

    // Fetch Related Gadgets
    let relatedGadgets = [];
    if (gadget.contentType) {
        const rawRelated = await db.collection('gadgets')
            .find({ 
                contentType: gadget.contentType, 
                _id: { $ne: gadget._id },
                isActive: true 
            })
            .sort({ createdAt: -1 })
            .limit(3)
            .project({ headerImage: 1, title: 1, slug: 1, createdAt: 1 }) // Only fetch needed fields
            .toArray();

        // Fix images in related gadgets too
        relatedGadgets = rawRelated.map(item => {
            if (item.headerImage && item.headerImage.startsWith('data:image/')) {
                item.headerImage = `/api/gadget-image/${item.slug}`;
            }
            return { ...item, categoryName };
        });
    }

    delete gadget.views;

    const responseData = {
        gadget: { ...gadget, categoryName },
        relatedGadgets // Standardized casing
    };

    // Cache the clean result
    gadgetCache.set(cacheKey, responseData);

    if (incrementView && !skipViewCount) {
        setImmediate(() => updateViewCountAsync(slug));
    }

    return NextResponse.json(responseData, { 
        status: 200,
        headers: {
            'Cache-Control': 'public, max-age=1800, s-maxage=3600',
            'X-Cache': 'MISS'
        }
    });

  } catch (error) {
    console.error('Error in GET /api/gadgets/[slug]:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}