// Normalize HTML produced by the dashboard editor before publishing it.
// This is intentionally string-based so it works in both server and client
// components without adding a browser-only HTML parser to the bundle.
export function normalizeRichContent(html = '') {
  const normalized = String(html)
    .replace(/&nbsp;|&#160;|&#xA0;/gi, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/(<p\b[^>]*>)\s*(?:<br\s*\/?>)?\s*(<\/p>)/gi, '');

  if (
    !/<table\b/i.test(normalized) ||
    normalized.includes('article-table-scroll')
  ) {
    return normalized;
  }

  return normalized
    .replace(
      /<table\b([^>]*)>/gi,
      '<div class="article-table-scroll" role="region" aria-label="Scrollable content table" tabindex="0"><table$1>'
    )
    .replace(/<\/table>/gi, '</table></div>');
}
