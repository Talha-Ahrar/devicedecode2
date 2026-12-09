import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawQuery = searchParams.get('q') || '';
    
    // 1. Strict Clean: "My Article" -> "myarticle"
    const cleanQuery = rawQuery.toLowerCase().replace(/[^a-z0-9]/g, '');

    if (!cleanQuery || cleanQuery.length < 2) {
      return NextResponse.json({ success: false, data: [] });
    }

    const db = await connectDB();
    const collection = db.collection('mobiles');

    // Fire-and-forget search analytics logging
    (async () => {
      try {
        const historyCollection = db.collection('search_analytics');
        await historyCollection.updateOne(
          { term: cleanQuery, type: 'mobile' },
          { 
            $inc: { count: 1 }, 
            $set: { lastSearched: new Date(), originalQuery: rawQuery } 
          },
          { upsert: true }
        );
      } catch (e) {
        console.error("Mobile search logging error", e); 
      }
    })();

    const pipeline = [
      // Search real fields as well as the optional legacy cleanSlug. Many
      // records do not have cleanSlug, so relying on it hides valid phones.
      {
        $match: {
          isActive: true,
          $or: [
            { cleanSlug: { $regex: cleanQuery, $options: 'i' } },
            { brand: { $regex: rawQuery.trim(), $options: 'i' } },
            { model: { $regex: rawQuery.trim(), $options: 'i' } },
            { slug: { $regex: rawQuery.trim().replace(/\s+/g, '-'), $options: 'i' } },
            {
              $expr: {
                $regexMatch: {
                  input: {
                    $replaceAll: {
                      input: {
                        $toLower: {
                          $concat: [
                            { $ifNull: ['$brand', ''] },
                            { $ifNull: ['$model', ''] }
                          ]
                        }
                      },
                      find: ' ',
                      replacement: ''
                    }
                  },
                  regex: cleanQuery,
                  options: 'i'
                }
              }
            }
          ]
        }
      },
      // 2. Score results to prioritize better matches.
      {
        $addFields: {
          score: {
            $switch: {
              branches: [
                { case: { $eq: ["$cleanSlug", cleanQuery] }, then: 100 },
                {
                  case: {
                    $regexMatch: {
                      input: { $ifNull: ['$cleanSlug', ''] },
                      regex: `^${cleanQuery}`,
                      options: 'i'
                    }
                  },
                  then: 80
                }
              ],
              default: 50
            }
          }
        }
      },
      // 3. Sort by score and views.
      { $sort: { score: -1, "views.default": -1 } },
      // 4. Limit to a reasonable number for a dropdown.
      { $limit: 6 },
      // 5. Project only the fields needed by the frontend to keep the payload small.
      {
        $project: {
          _id: 1,
          brand: 1,
          model: 1,
          fullName: {
            $trim: {
              input: {
                $concat: [
                  { $ifNull: ['$brand', ''] },
                  ' ',
                  { $ifNull: ['$model', ''] }
                ]
              }
            }
          },
          slug: 1,
          publishDate: 1,
          releaseYear: { $substr: [{ $ifNull: ["$publishDate", ""] }, 0, 4] }
        }
      }
    ];

    const results = await collection.aggregate(pipeline, { maxTimeMS: 2000 }).toArray();

    return NextResponse.json({
      success: true,
      data: results
    });

  } catch (error) {
    console.error("Mobile Search API Error:", error);
    return NextResponse.json({ success: false, error: "Server Error" }, { status: 500 });
  }
}
