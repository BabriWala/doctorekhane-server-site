const crypto = require('node:crypto');
const Translation = require('../models/Translation');
const Settings = require('../models/LanguageSettings');
const seed = require('../locales/catalog.json');
const normalize = value => String(value).replace(/\s+/g, ' ').trim();
const keyFor = source => crypto.createHash('sha256').update(normalize(source)).digest('hex');
const sourceLanguage = source => {
  const text = source.replace(/\{\{\w+\}\}|https?:\/\/\S+/g, '');
  return /[\u0980-\u09ff]/.test(text) ? (/[a-z]/i.test(text) ? null : 'bn') : 'en';
};
async function settings() { return await Settings.findOne({ key: 'languages' }) || new Settings(); }
async function register(entries, scope = 'interface') {
  if (!entries.length) return;
  const unique = new Map();
  for (const entry of entries) {
    const source = normalize(entry.source);
    if (!source || !/[A-Za-z\u0980-\u09ff]/.test(source)) continue;
    const key = keyFor(source);
    const language = sourceLanguage(source);
    unique.set(key, { updateOne: { filter: { key }, update: { $setOnInsert: { key, source, scope, en: entry.en || (language === 'en' ? source : ''), bn: entry.bn || (language === 'bn' ? source : '') }, $addToSet: { contexts: { $each: entry.contexts || [] } } }, upsert: true } });
  }
  if (unique.size) await Translation.bulkWrite([...unique.values()], { ordered: false });
}
let seeded;
async function ensureSeed() { if (!seeded) seeded = register(seed).catch(error => { seeded = null; throw error; }); return seeded; }
const missing = { $or: [{ en: '' }, { bn: '' }, { en: { $exists: false } }, { bn: { $exists: false } }] };
async function coverage() {
  await ensureSeed();
  const [total, incomplete, interfaceMissing] = await Promise.all([Translation.countDocuments(), Translation.countDocuments(missing), Translation.countDocuments({ scope: 'interface', ...missing })]);
  return { total, complete: total - incomplete, incomplete, interfaceMissing };
}
module.exports = { normalize, keyFor, sourceLanguage, settings, register, ensureSeed, coverage, missing };
