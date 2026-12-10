export function getServerApiBaseUrl(publicUrl) {
  return (process.env.INTERNAL_API_URL || publicUrl).replace(/\/+$/, '');
}
