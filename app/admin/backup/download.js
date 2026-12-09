async function backupRequest(params, options = {}) {
  const query = new URLSearchParams(params);
  const response = await fetch(`/api/dashboard/backup?${query}`, {
    cache: 'no-store',
    credentials: 'include',
    ...options
  });
  // A platform timeout can return HTML/text rather than our JSON error.
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error || `Backup request failed (HTTP ${response.status}). Please try again.`);
  if (!result?.success) throw new Error(result?.error || 'Server error during backup');
  return result;
}

export async function downloadBackup(onProgress) {
  const manifest = await backupRequest({});
  const files = Object.create(null);
  const collectionStats = [];
  for (const [index, name] of manifest.collections.entries()) {
    const documents = [];
    let after = null;
    do {
      const params = { collection: name };
      if (after !== null) params.after = after;
      const page = await backupRequest(params);
      for (const document of page.documents) documents.push(document);
      after = page.nextCursor;
      onProgress(name, documents.length, index, manifest.collections.length);
    } while (after !== null);
    files[name] = documents;
    collectionStats.push({ name, count: documents.length });
  }
  return { ...manifest, files, collectionStats };
}

export function recordBackupCompletion(result) {
  return backupRequest({}, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ timestamp: result.timestamp, collectionStats: result.collectionStats })
  });
}
