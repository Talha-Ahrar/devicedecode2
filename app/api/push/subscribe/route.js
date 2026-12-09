import { connectDB } from '@/lib/mongodb';

export async function POST(request) {
  try {
    const subscription = await request.json();
    if (!subscription?.endpoint) {
      return new Response(JSON.stringify({ success: false, message: 'Invalid subscription' }), { status: 400 });
    }

    const db = await connectDB();
    const collection = db.collection('push_subscriptions');

    await collection.updateOne(
      { endpoint: subscription.endpoint },
      { $set: { subscription, updatedAt: new Date() } },
      { upsert: true }
    );

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (error) {
    return new Response(JSON.stringify({ success: false }), { status: 500 });
  }
}
