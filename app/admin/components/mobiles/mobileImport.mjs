export const RAM_OPTIONS = [1, 2, 3, 4, 6, 8, 12, 14, 16, 18, 24, 32];
export const STORAGE_OPTIONS = [16, 32, 64, 128, 256, 512, 1024, 2048];

const normalize = value => value.trim().replace(/\s+/g, ' ').toLowerCase();
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const stripNewMarker = value => value.replace(/^\s*\[new\]\s*/i, '');

function readField(text, label) {
  const marker = `\\*\\*${label}(?::\\*\\*|\\*\\*:)`;
  const match = new RegExp(`(?:^|\\r?\\n|(?=${marker}))[ \\t]*(?:[-*][ \\t]+)?(?:${marker}|${label}:)[ \\t]*`, 'i').exec(text);
  if (!match) return undefined;
  const value = text.slice(match.index + match[0].length);
  return value.split(/\r?\n|\*\*(?:Mobile Name|Release Date|SEO Title|SEO Meta Description|Tags)(?::\*\*|\*\*:)/i, 1)[0].trim();
}

function readTags(text) {
  const match = /(?:^|\r?\n|(?=\*\*Tags(?::\*\*|\*\*:)))[ \t]*(?:[-*][ \t]+)?(?:\*\*Tags(?::\*\*|\*\*:)|Tags:)[ \t]*/i.exec(text);
  if (!match) return [];
  const content = text.slice(match.index + match[0].length).split(
    /\r?\n[ \t]*(?:(?:#{1,6}[ \t]*)?(?:\*\*)?(?:\d+\.[ \t]*)?(?:RAM AND STORAGE|SPECIFICATIONS TABLE|BASIC & SEO DETAILS)\b|(?:[-*][ \t]+)?(?:\*\*)?(?:Mobile Name|Release Date|SEO Title|SEO Meta Description):)/i,
    1
  )[0];
  return [...new Set(content.split(/[,\r\n]+/).map(tag => tag.trim().replace(/^[-*]\s+/, '')).filter(Boolean))];
}

export function mobileTextFromClipboardHtml(html) {
  if (!html) return null;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const blockTags = new Set(['DIV', 'P', 'LI', 'UL', 'OL', 'SECTION', 'ARTICLE', 'PRE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6']);
  const render = node => {
    if (node.nodeType === 3) return node.nodeValue;
    if (node.nodeType !== 1 || ['SCRIPT', 'STYLE'].includes(node.tagName)) return '';
    if (node.tagName === 'BR') return '\n';
    if (node.tagName === 'TABLE') {
      return `\n${Array.from(node.querySelectorAll('tr')).filter(row => row.closest('table') === node).map(row =>
        Array.from(row.children).filter(cell => ['TH', 'TD'].includes(cell.tagName))
          .map(cell => cell.textContent.replace(/\s+/g, ' ').trim()).join('\t')
      ).join('\n')}\n`;
    }
    const content = Array.from(node.childNodes).map(render).join('');
    if (['B', 'STRONG'].includes(node.tagName)) return `**${content}**`;
    return blockTags.has(node.tagName) ? `\n${content}\n` : content;
  };
  const text = render(doc.body).replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  return /SPECIFICATIONS TABLE/i.test(text) && getSpecRows(text).length ? text : null;
}

function getSpecRows(text) {
  const rows = [];
  const table = text.match(/(?:^|\n)[ \t]*(?:#{1,6}[ \t]*)?(?:\*\*)?(?:\d+\.[ \t]*)?SPECIFICATIONS TABLE(?:\*\*)?[ \t]*(?:\r?\n|(?=Category|\*\*Category\*\*))([\s\S]*)/i)?.[1];
  if (!table) return rows;
  const lines = table.split(/\r?\n/);
  if (lines.some(line => line.split(/\||\t/).length >= 3)) {
    for (const line of lines) {
      const cells = (line.includes('\t') ? line.split('\t') : line.trim().replace(/^\||\|$/g, '').split('|'))
        .map(cell => cell.trim().replace(/^\*\*|\*\*$/g, ''));
      if (cells.length >= 3 && !/^category$/i.test(cells[0]) && !/^[-:\s]+$/.test(cells[0])) {
        rows.push({ category: cells[0], title: cells[1], value: cells.slice(2).join(' | ') });
      } else if (line.trim() && !/^[-:\s|]+$/.test(line) && !/^category\b/i.test(cells[0])) {
        rows.push({ category: '', content: line.trim() });
      }
    }
    return rows;
  }
  const markers = [...table.matchAll(/\*\*([^*\n]+)\*\*/g)];
  if (markers.length) {
    for (let i = 0; i < markers.length; i++) {
      const category = markers[i][1].trim();
      const content = table.slice(markers[i].index + markers[i][0].length, markers[i + 1]?.index ?? table.length).trim();
      if (content) rows.push({ category, content });
    }
    return rows;
  }
  const cells = lines.map(line => line.trim());
  while (cells.length && !cells[0]) cells.shift();
  while (cells.length && !cells[cells.length - 1]) cells.pop();
  if (cells.length >= 3 && /^category$/i.test(cells[0]) &&
      /^sub-specification$/i.test(cells[1]) && /^value$/i.test(cells[2])) {
    if (cells.some(cell => !cell)) {
      return [{ category: '', content: 'Table contains empty cells or lines; use a tab-separated table or enter missing values.' }];
    }
    for (let i = 3; i < cells.length; i += 3) {
      if (i + 2 < cells.length) rows.push({ category: cells[i], title: cells[i + 1], value: cells[i + 2] });
      else rows.push({ category: '', content: cells.slice(i).join(' / ') });
    }
  } else {
    for (const line of cells) rows.push({ category: '', content: line });
  }
  return rows;
}

export function parseMobileImport(text, specs) {
  const fields = {};
  const sections = {};
  const warnings = [];
  const seoTitle = readField(text, 'SEO Title');
  if (seoTitle) fields.seoTitle = seoTitle;
  const description = readField(text, 'SEO Meta Description');
  if (description) fields.metaDescription = description;
  const tags = readTags(text);
  if (tags.length) fields.tags = tags;
  const rows = getSpecRows(text);
  if (!rows.length && /SPECIFICATIONS TABLE/i.test(text)) warnings.push('Could not read specification rows. Use a Markdown or tab-separated table.');
  for (const row of rows) {
    const category = specs.find(spec => normalize(spec.name) === normalize(row.category)) ||
      specs.find(spec => normalize(spec.name) === normalize(stripNewMarker(row.category)));
    if (!category) {
      warnings.push(`Category not found: ${row.category || row.content}${row.category && (row.content || row.title) ? ` - ${row.content || `${row.title}: ${row.value}`}` : ''}`);
      continue;
    }
    let title = row.title;
    let value = row.value;
    if (!title) {
      const subnames = [...(category.subnames || [])].sort((a, b) => b.length - a.length);
      let content = row.content || '';
      title = subnames.find(subname => new RegExp(`^${escapeRegex(subname).replace(/\s+/g, '\\s+')}`, 'i').test(content));
      if (!title) {
        content = stripNewMarker(content);
        title = subnames.find(subname => new RegExp(`^${escapeRegex(subname).replace(/\s+/g, '\\s+')}`, 'i').test(content));
      }
      if (title) value = content.slice(content.match(new RegExp(`^${escapeRegex(title).replace(/\s+/g, '\\s+')}`, 'i'))[0].length).trim();
    }
    const matchedTitle = title && ((category.subnames || []).find(subname => normalize(subname) === normalize(title)) ||
      (category.subnames || []).find(subname => normalize(subname) === normalize(stripNewMarker(title))));
    if (!matchedTitle || !value) {
      warnings.push(`Sub-specification not found or value missing in ${category.name}: ${row.content || `${row.title}: ${row.value}`}`);
      continue;
    }
    if (!sections[category.name]) sections[category.name] = [];
    if (sections[category.name].some(item => item.title === matchedTitle)) {
      warnings.push(`Duplicate specification in ${category.name}: ${matchedTitle}. Review the pasted rows.`);
      continue;
    }
    sections[category.name].push({ title: matchedTitle, description: value, link: '' });
  }
  if (!Object.keys(fields).length && !Object.keys(sections).length && !warnings.length) {
    warnings.push('No supported mobile data found in the pasted text.');
  }
  return { fields, sections, warnings };
}

export function mergeImportedSections(existing, imported) {
  const sections = { ...existing };
  for (const [category, rows] of Object.entries(imported)) {
    const merged = (sections[category] || []).filter(item => item.title || item.description || item.link);
    for (const row of rows) {
      const index = merged.findIndex(item => normalize(item.title || '') === normalize(row.title));
      if (index >= 0) merged[index] = { ...merged[index], description: row.description };
      else merged.push(row);
    }
    sections[category] = merged;
  }
  return sections;
}
