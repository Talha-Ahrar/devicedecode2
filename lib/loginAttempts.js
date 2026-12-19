const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export async function reserveLoginAttempt(db, realm, identifier, now = new Date()) {
  const collection = db.collection('login_attempt_limits');
  await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  const id = `${realm}:${identifier.trim().toLowerCase()}`;
  const expiresAt = new Date(now.getTime() + WINDOW_MS);
  const pipeline = [
      {
        $set: {
          attempts: {
            $cond: [
              { $lte: [{ $ifNull: ['$expiresAt', now] }, now] },
              1,
              { $add: [{ $ifNull: ['$attempts', 0] }, 1] },
            ],
          },
          expiresAt: {
            $cond: [
              { $lte: [{ $ifNull: ['$expiresAt', now] }, now] },
              expiresAt,
              '$expiresAt',
            ],
          },
        },
      },
      {
        $set: {
          expiresAt: { $cond: [{ $eq: ['$attempts', MAX_ATTEMPTS] }, expiresAt, '$expiresAt'] },
        },
      },
    ];
  let record;
  try {
    record = await collection.findOneAndUpdate(
      { _id: id }, pipeline, { upsert: true, returnDocument: 'after' }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
    record = await collection.findOneAndUpdate(
      { _id: id }, pipeline, { upsert: false, returnDocument: 'after' }
    );
    if (!record) throw error;
  }
  return {
    allowed: record.attempts <= MAX_ATTEMPTS,
    retryAfter: Math.max(1, Math.ceil((record.expiresAt.getTime() - now.getTime()) / 1000)),
    clear: () => collection.deleteOne({ _id: id, attempts: record.attempts, expiresAt: record.expiresAt }),
  };
}
