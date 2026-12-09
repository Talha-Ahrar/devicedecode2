import webPush from 'web-push';
import { connectDB } from '@/lib/mongodb';

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
const ADMIN_KEY = process.env.PUSH_ADMIN_KEY;

if (PUBLIC_KEY && PRIVATE_KEY) {
  webPush.setVapidDetails(
    'mailto:admin@devicedecode.com',
    PUBLIC_KEY,
    PRIVATE_KEY
  );
}

export async function POST(request) {
  try {
    const adminKey = request.headers.get('x-admin-key');
    if (!ADMIN_KEY || adminKey !== ADMIN_KEY) {
      return new Response(JSON.stringify({ success: false, message: 'Unauthorized' }), { status: 401 });
    }

    if (!PUBLIC_KEY || !PRIVATE_KEY) {
      return new Response(JSON.stringify({ success: false, message: 'VAPID keys missing' }), { status: 500 });
    }

    const body = await request.json();
    const payload = {
      title: body?.title || 'DeviceDecode',
      body: body?.body || 'New update available',
      url: body?.url || '/',
      icon: body?.icon || '/android-chrome-192x192.png'
    };

    const db = await connectDB();
    const collection = db.collection('push_subscriptions');
    const subs = await collection.find({}).toArray();

    const sendResults = await Promise.allSettled(
      subs.map(({ subscription }) =>
        webPush.sendNotification(subscription, JSON.stringify(payload))
      )
    );

    // Remove invalid subscriptions
    const invalidEndpoints = [];
    sendResults.forEach((result, idx) => {
      if (result.status === 'rejected') {
        const statusCode = result.reason?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          invalidEndpoints.push(subs[idx].subscription.endpoint);
        }
      }
    });

    if (invalidEndpoints.length > 0) {
      await collection.deleteMany({ endpoint: { $in: invalidEndpoints } });
    }

    return new Response(JSON.stringify({ success: true, sent: subs.length, removed: invalidEndpoints.length }), { status: 200 });
  } catch {
    return new Response(JSON.stringify({ success: false }), { status: 500 });
  }
}
