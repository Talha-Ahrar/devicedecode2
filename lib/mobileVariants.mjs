export function getRamStorageVariants(ramStorage) {
  if (!Array.isArray(ramStorage)) return [];

  const variants = new Map();
  for (const item of ramStorage) {
    const ram = Number(item?.ram);
    const storage = Number(item?.storage);
    if (!Number.isFinite(ram) || ram <= 0 || !Number.isFinite(storage) || storage <= 0) {
      continue;
    }

    const key = `${ram}:${storage}`;
    if (!variants.has(key)) {
      variants.set(key, {
        ram,
        storage,
        label: `${ram}GB RAM / ${storage}GB storage`,
      });
    }
  }

  return [...variants.values()];
}
