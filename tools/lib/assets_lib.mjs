// Visual asset library of a film (films/<t>/assets/library/): licence ledger shared by tools/polyhaven.mjs (writes) and
// tools/lib/credits.mjs (reads). Zero dependencies.
//   films/<t>/assets/library/LICENSES.csv   one row per asset:
//   slug,source,id,type,name,author,licence,licence_url,source_url,downloaded,sha256,credit,files,mock
//     files = film-relative paths joined by ";" ; sha256 = of the first (main) file ; mock = "1" for fixture downloads
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const ASSET_CSV = 'assets/library/LICENSES.csv';
const HEAD = ['slug', 'source', 'id', 'type', 'name', 'author', 'licence', 'licence_url', 'source_url', 'downloaded', 'sha256', 'credit', 'files', 'mock'];
const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else inQ = false; } else cell += c; }
    else if (c === '"') inQ = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some((x) => x !== '')) rows.push(row); row = []; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); if (row.some((x) => x !== '')) rows.push(row); }
  return rows;
}

// -> [{slug, source, ..., files: string[], mock: boolean}]
export function readAssetRows(filmDir) {
  const f = join(filmDir, ASSET_CSV);
  if (!existsSync(f)) return [];
  const [head, ...rows] = parseCsv(readFileSync(f, 'utf8'));
  if (!head) return [];
  return rows.map((r) => {
    const o = Object.fromEntries(head.map((k, i) => [k, r[i] ?? '']));
    return { ...o, files: o.files ? o.files.split(';') : [], mock: o.mock === '1' };
  });
}

// add or replace the row with rec.slug
export function writeAssetRow(filmDir, rec) {
  const rows = readAssetRows(filmDir).filter((r) => r.slug !== rec.slug);
  rows.push(rec);
  mkdirSync(join(filmDir, 'assets', 'library'), { recursive: true });
  const line = (r) => HEAD.map((k) => q(k === 'files' ? (r.files || []).join(';') : k === 'mock' ? (r.mock ? '1' : '') : r[k])).join(',');
  writeFileSync(join(filmDir, ASSET_CSV), [HEAD.join(','), ...rows.map(line)].join('\n') + '\n');
}
