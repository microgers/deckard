// Builds src/data/search.json for Discover: the Census Bureau's everyday terms for each
// industry, plus an int8 "meaning" vector per industry (all-MiniLM-L6-v2).
// Run when atlas.json changes:
//   1. Download https://www.census.gov/naics/2022NAICS/2022_NAICS_Index_File.xlsx and save it as JSON rows [[code, term], ...]
//   2. npm i --no-save @huggingface/transformers@3
//   3. node scripts/build-search-index.mjs src/data/atlas.json <index.json> src/data/search.json
// Original line: everyday terms per industry + an int8 meaning vector per industry.
import { pipeline } from '@huggingface/transformers';
import fs from 'fs';
const [atlasPath, censusPath, outPath] = process.argv.slice(2);
const atlas = JSON.parse(fs.readFileSync(atlasPath, 'utf8')).rows;
const census = JSON.parse(fs.readFileSync(censusPath, 'utf8')).slice(1);
const terms = {};
for (const [c, t] of census) { if (!t) continue; (terms[c] = terms[c] || []).push(t.trim()); }
const ext = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { dtype: 'q8' });
const DRW = { M: 'required by law or code, steady demand, recession resistant, compliance inspections', C: 'contracts and routes, recurring revenue, repeat customers', R: 'reorders, repeat customers', N: 'recurring need, repeat customers', A: 'rent on an asset', S: 'subscriptions, recurring revenue, software', D: 'consumer spending, discretionary', P: 'project work, one-time jobs' };
const CUW = { B: 'sells to businesses, B2B, commercial', H: 'sells to households, homeowners, consumers', G: 'sells to government', X: 'mixed customers' };
const LIW = { 0: 'no license needed', 1: 'licensed staff or permits', 2: 'owner license required' };
const CAW = { L: 'low capital, cheap to start', M: 'medium capital', H: 'heavy equipment, capital intensive' };
const out = [];
for (const r of atlas) {
  const tt = terms[r.c] || [];
  const extra = [...(r.p || []).map((p) => p.n + '. ' + (p.what || '')), ...(r.n || []).map((n) => (typeof n === 'string' ? n : n.n || ''))].join(' ');
  const attrs = [DRW[r.dr], CUW[r.cu], LIW[r.li], CAW[r.ca]].filter(Boolean).join(', ');
  const kinds = (r.ty || []).map((t) => t.n + ': ' + t.d).join(' ');
  const text = (r.pn ? r.pn + '. ' : '') + r.t + '. ' + attrs + '. ' + (r.al || []).join(', ') + '. ' + kinds + ' ' + (r.note || '') + ' ' + (r.d || '').slice(0, 300) + ' ' + tt.slice(0, 25).join(', ') + ' ' + extra.slice(0, 400);
  const v = await ext(text, { pooling: 'mean', normalize: true });
  const q = Array.from(v.data, (x) => Math.max(-127, Math.min(127, Math.round(x * 127))));
  out.push({ c: r.c, terms: tt, v: Buffer.from(Int8Array.from(q).buffer).toString('base64') });
}
fs.writeFileSync(outPath, JSON.stringify(out));
console.log('done', out.length, fs.statSync(outPath).size);
