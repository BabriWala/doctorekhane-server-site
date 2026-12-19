const router = require('express').Router();
const { protect, adminOnly } = require('../middleware/auth');
const Translation = require('../models/Translation');
const service = require('../services/translation');
const { locations } = require('../services/translation-groups');
const { scanContent, refreshContentCatalog } = require('../services/translation-content');
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
// Preserve the saved night boundary when reading older five-period schedules.
const fourPeriods = times => times.length === 5 ? times.filter((_, i) => i !== 3) : times;
router.get('/catalog', wrap(async (req, res) => {
  await service.ensureSeed();
  await refreshContentCatalog();
  const config = await service.settings();
  const data = await Translation.find({ $or: [{ scope: 'interface' }, { published: true }] }).select('source en bn -_id').lean();
  res.set('Cache-Control', 'no-store').json({ enabled: config.enabled, defaultLanguage: config.defaultLanguage, periods: fourPeriods(config.periods), entries: data });
}));
router.use(protect, adminOnly);
router.get('/periods', wrap(async (req,res) => res.json(fourPeriods((await service.settings()).periods))));
router.put('/periods', wrap(async (req,res) => {
  const times = req.body.periods;
  if (!Array.isArray(times) || times.length !== 4 || times.some((v,i) =>
    typeof v !== 'string' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v) || (i > 0 && times[i-1] >= v)
  )) return res.status(400).json({message:'Invalid time range'});
  const settings = await service.settings();
  settings.periods = times;
  await settings.save();
  res.json(settings.periods);
}));
router.post('/lookup', wrap(async (req, res) => {
  if (!Array.isArray(req.body.sources) || req.body.sources.length > 200 || req.body.sources.some(s => typeof s !== 'string' || s.length > 50000)) return res.status(400).json({ message: 'Invalid translation fields.' });
  const data = await Translation.find({ key: { $in: req.body.sources.map(service.keyFor) } }).lean();
  res.json({ data });
}));
router.post('/content', wrap(async (req, res) => {
  const entries = req.body.entries;
  const groups = ['Doctors', 'Hospitals', 'Blogs', 'Ambulances', 'Blood donors', 'Ambulance page'];
  if (!groups.includes(req.body.group) || !Array.isArray(entries) || entries.length > 200) return res.status(400).json({ message: 'Invalid translation fields.' });
  const variables = value => (value.match(/\{\{\w+\}\}/g) || []).sort().join('|');
  const keys = new Set();
  for (const entry of entries) {
    if (!entry || ['source', 'en', 'bn'].some(k => typeof entry[k] !== 'string' || !entry[k].trim() || entry[k].length > 50000) || variables(entry.source) !== variables(entry.en) || variables(entry.source) !== variables(entry.bn)) return res.status(400).json({ message: 'Enter both English and Bengali translations.' });
    const key = service.keyFor(entry.source);
    if (keys.has(key)) return res.status(400).json({ message: 'Invalid translation fields.' });
    keys.add(key);
    const current = await Translation.findOne({ key: service.keyFor(entry.source) });
    if (current && current.revision !== entry.revision) return res.status(409).json({ message: 'This translation changed. Reload it before saving.' });
  }
  for (const entry of entries) {
    const key = service.keyFor(entry.source);
    try {
      const result = await Translation.updateOne({ key, revision: entry.revision ?? 0 }, {
        $set: { en: entry.en.trim(), bn: entry.bn.trim(), 'edited.en': true, 'edited.bn': true },
        $setOnInsert: { key, source: service.normalize(entry.source), scope: 'content', published: false },
        $addToSet: { contexts: `Editor:${req.body.group}` }, $inc: { revision: 1 },
      }, { upsert: true });
      if (!result.modifiedCount && !result.upsertedCount) return res.status(409).json({ message: 'This translation changed. Reload it before saving.' });
    } catch (error) { if (error.code === 11000) return res.status(409).json({ message: 'This translation changed. Reload it before saving.' }); throw error; }
  }
  res.json({ data: await Translation.find({ key: { $in: entries.map(e => service.keyFor(e.source)) } }).lean() });
}));
router.get('/settings', wrap(async (req, res) => {
  const config = await service.settings();
  res.json({ enabled: config.enabled, defaultLanguage: config.defaultLanguage, coverage: await service.coverage() });
}));
router.get('/groups', wrap(async (req, res) => {
  await service.ensureSeed();
  const rows = await Translation.find().select('contexts').lean();
  res.json({ data: [...new Set(rows.flatMap(locations))].sort() });
}));
router.put('/settings', wrap(async (req, res) => {
  if (req.user.account.role !== 'superadmin') return res.status(403).json({ message: 'Only a superadmin can change language settings.' });
  const config = await service.settings();
  if (req.body.defaultLanguage !== undefined && !['en', 'bn'].includes(req.body.defaultLanguage)) return res.status(400).json({ message: 'Choose English or Bengali.' });
  for (const field of ['enabled']) if (req.body[field] !== undefined && typeof req.body[field] !== 'boolean') return res.status(400).json({ message: 'Invalid language setting.' });
  if (req.body.enabled === true && (await service.coverage()).interfaceMissing) return res.status(409).json({ message: 'Complete both translations for every interface entry before enabling languages.' });
  for (const field of ['enabled', 'defaultLanguage']) if (req.body[field] !== undefined) config[field] = req.body[field];
  await config.save(); res.json({ success: true });
}));
router.get('/', wrap(async (req, res) => {
  await service.ensureSeed();
  const filter = {};
  if (req.query.group) {
    const candidates = await Translation.find().select('contexts key').lean();
    filter.key = { $in: candidates.filter(entry => locations(entry).includes(req.query.group)).map(entry => entry.key) };
  }
  if (['interface', 'content'].includes(req.query.scope)) filter.scope = req.query.scope;
  if (req.query.missing === 'true') Object.assign(filter, service.missing);
  if (req.query.search) {
    const search = String(req.query.search).slice(0, 150).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.$and = [{ $or: ['source', 'en', 'bn', 'contexts'].map(field => ({ [field]: { $regex: search, $options: 'i' } })) }];
  }
  const page = Math.max(1, parseInt(req.query.page, 10) || 1), limit = 20;
  const [data, totalItems] = await Promise.all([Translation.find(filter).sort({ source: 1 }).skip((page - 1) * limit).limit(limit).lean(), Translation.countDocuments(filter)]);
  res.json({ data: data.map(entry => ({ ...entry, locations: locations(entry) })), pagination: { currentPage: page, totalPages: Math.ceil(totalItems / limit), totalItems } });
}));
router.put('/:key', wrap(async (req, res) => {
  const entry = await Translation.findOne({ key: req.params.key });
  if (!entry) return res.status(404).json({ message: 'Translation not found.' });
  if (!Number.isInteger(req.body.revision) || req.body.revision !== entry.revision) return res.status(409).json({ message: 'This translation changed. Reload it before saving.' });
  const updates = {};
  for (const locale of ['en', 'bn']) {
    const value = req.body[locale];
    if (typeof value !== 'string' || !value.trim() || value.length > 50000) return res.status(400).json({ message: 'Enter both English and Bengali translations.' });
    const variables = text => (text.match(/\{\{\w+\}\}/g) || []).sort().join('|');
    if (variables(value) !== variables(entry.source)) return res.status(400).json({ message: 'Keep all {{variable}} placeholders unchanged.' });
    updates[locale] = value.trim(); updates[`edited.${locale}`] = true;
  }
  const saved = await Translation.findOneAndUpdate({ _id: entry._id, revision: req.body.revision }, { $set: updates, $inc: { revision: 1 } }, { new: true });
  if (!saved) return res.status(409).json({ message: 'This translation changed. Reload it before saving.' });
  res.json({ data: saved });
}));
router.post('/scan', wrap(async (req, res) => { const count = await scanContent(); res.json({ scanned: count, coverage: await service.coverage() }); }));
module.exports = router;
