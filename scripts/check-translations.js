const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const catalog = require('../locales/catalog.json');
const tokens = value => (value.match(/\{\{\w+\}\}/g) || []).sort();
const sources = new Set();
for (const entry of catalog) {
  assert(!sources.has(entry.source), `Duplicate source: ${entry.source}`);
  sources.add(entry.source);
  for (const language of ['en', 'bn']) {
    assert(entry[language]?.trim(), `Missing ${language}: ${entry.source}`);
    assert.deepEqual(tokens(entry[language]), tokens(entry.source), `Placeholders: ${entry.source}`);
  }
}
const bundled = catalog.map(({ source, en, bn }) => ({ source, en, bn }));
for (const project of ['doctorekhane-main-site', 'doctorekhane-admin-site']) {
  const file = path.resolve(__dirname, '../../', project, 'lib/localization/catalog.json');
  if (fs.existsSync(file)) assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), bundled, `${project}: catalog out of sync`);
}
console.log(`PASS ${catalog.length} bilingual entries, placeholders, unique sources, and available client bundles`);
