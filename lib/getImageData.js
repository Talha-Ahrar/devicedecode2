import { unstable_cache } from 'next/cache';
import { connectDB } from '@/lib/mongodb';

const collectionByType = {
  mobile: 'mobiles',
  news: 'news',
  gadget: 'gadgets',
  article: 'articles',
};

const getCachedImageData = unstable_cache(
  async (type, slug) => {
    const db = await connectDB();
    let item = await db.collection(collectionByType[type]).findOne(
      { slug },
      { projection: { image: 1, headerImage: 1 } }
    );

    if (!item && type === 'article') {
      item = await db.collection('news').findOne(
        { slug },
        { projection: { image: 1, headerImage: 1 } }
      );
    }

    if (!item) return null;

    return type === 'article'
      ? item.image || item.headerImage || null
      : item.headerImage || item.image || null;
  },
  ['image-data'],
  { revalidate: 86400 }
);

export function getImageData(type, slug) {
  return getCachedImageData(type, slug);
}
