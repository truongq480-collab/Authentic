/**
 * @file check-token-budget.mjs
 * @description Guardrail kiểm soát kích thước file & ước lượng token cho toàn bộ mã nguồn non-POS.
 * Chạy: `npm run check:budget`
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const LIMITS = {
  componentTs: 350,
  componentHtml: 300,
  componentScss: 400,
  serviceTs: 300,
};

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', '.git', 'dist', 'pos'].includes(entry.name)) continue;
      walk(full, acc);
    } else {
      acc.push(full);
    }
  }
  return acc;
}

const files = walk(path.join(ROOT, 'src'));
let totalLines = 0;
let totalChars = 0;
const warnings = [];

for (const file of files) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  if (rel.endsWith('.test.ts') || rel.endsWith('.spec.ts')) continue;
  const content = fs.readFileSync(file, 'utf8');
  const lines = content.split('\n').length;
  const chars = content.length;
  totalLines += lines;
  totalChars += chars;

  let limit = null;
  if (rel.endsWith('.component.ts')) limit = LIMITS.componentTs;
  else if (rel.endsWith('.component.html')) limit = LIMITS.componentHtml;
  else if (rel.endsWith('.component.scss')) limit = LIMITS.componentScss;
  else if (rel.endsWith('.service.ts')) limit = LIMITS.serviceTs;

  if (limit && lines > limit) {
    warnings.push({
      file: rel,
      lines,
      limit,
      estTokens: Math.round(chars / 3.8),
    });
  }
}

warnings.sort((a, b) => b.estTokens - a.estTokens);

console.log('=== AUTHENTIC TOKEN BUDGET REPORT (Non-POS) ===');
console.log(`Total files: ${files.length} | Total lines: ${totalLines} | Est. tokens: ~${Math.round(totalChars / 3.8).toLocaleString('en-US')}`);
console.log(`Files exceeding soft budget: ${warnings.length}`);
console.log('\nTop 15 largest files over budget:');
for (const w of warnings.slice(0, 15)) {
  console.log(`  ${String(w.lines).padStart(5)} lines (limit ${w.limit}) | ~${String(w.estTokens).padStart(6)} tok | ${w.file}`);
}
