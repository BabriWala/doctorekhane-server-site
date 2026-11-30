const { register, keyFor } = require('./translation');
const Translation = require('../models/Translation');
// Only published directory/editorial fields are registered for manual translation.
// Patient records, messages, contact details, account data and private notes are excluded.
const definitions = [
  ['Doctor', { 'professional.status': 'Active' }, ['personalDetails.firstName', 'personalDetails.middleName', 'personalDetails.lastName', 'personalDetails.about', 'professional.allDegrees', 'professional.position', 'professional.department', 'professional.field', 'specialization.field', 'specialization.description', 'education.degree', 'education.institution', 'experience.hospitalName', 'experience.role', 'chambers.chamberName', 'chambers.address.city', 'chambers.address.state', 'chambers.address.street', 'chambers.address.country', 'languages', 'services', 'conditionsTreated']],
  ['Hospital', { 'basicInfo.status': 'Active' }, ['basicInfo.name', 'basicInfo.type', 'basicInfo.description', 'basicInfo.services', 'basicInfo.facilities', 'basicInfo.insurance', 'basicInfo.accreditations', 'departments.name', 'departments.services', 'address.city', 'address.state', 'address.country', 'address.district', 'address.street', 'address.address']],
  ['Blog', { status: 'published' }, ['title', 'summary', 'content', 'category', 'tags', 'authorName']],
  ['Ambulance', {}, ['basicInfo.driverName', 'basicInfo.type', 'address.city', 'address.district', 'address.state', 'address.address']],
  ['BloodDonor', { 'donationInfo.isActive': true }, ['basicInfo.firstName', 'basicInfo.middleName', 'basicInfo.lastName', 'address.city', 'address.district', 'address.street', 'address.state', 'address.address']],
  ['AmbulancePageSettings', {}, ['title', 'subtitle', 'emergencyTitle', 'emergencyDescription', 'bookingTitle', 'bookingDescription', 'tipsTitle', 'emergencyTips', 'providersTitle']],
];
function valuesAt(value, parts) {
  if (Array.isArray(value)) return value.flatMap(item => valuesAt(item, parts));
  if (!parts.length) return typeof value === 'string' ? [value] : [];
  return value == null ? [] : valuesAt(value[parts[0]], parts.slice(1));
}
async function scanContent() {
  let count = 0;
  const activeKeys = new Set();
  for (const [name, filter, fields] of definitions) {
    const Model = require('../models/' + name);
    for await (const record of Model.find(filter).select(fields.join(' ')).lean().cursor()) {
      const entries = fields.flatMap(field => valuesAt(record, field.split('.')).flatMap(source =>
        // Separate paragraphs make long articles easier to edit and preserve their layout.
        (field === 'content' ? source.split(/\r?\n/) : [source]).filter(Boolean).map(text => ({ source: text, contexts: [`${name}:${record._id}:${field}`] }))));
      if (name === 'Doctor' || name === 'BloodDonor') {
        const info = record.personalDetails || record.basicInfo;
        const source = [info?.firstName, info?.middleName, info?.lastName].filter(Boolean).join(' ');
        if (source) entries.push({ source, contexts: [`${name}:${record._id}:displayName`] });
      }
      for (const entry of entries) activeKeys.add(keyFor(entry.source));
      await register(entries, 'content'); count += entries.length;
    }
  }
  await Translation.updateMany({ scope: 'content', key: { $in: [...activeKeys] } }, { $set: { published: true } });
  await Translation.updateMany({ scope: 'content', key: { $nin: [...activeKeys] } }, { $set: { published: false } });
  await Translation.deleteMany({ scope: 'content', published: false, 'edited.en': { $ne: true }, 'edited.bn': { $ne: true } });
  return count;
}
let running, lastScan = 0;
async function refreshContentCatalog() {
  if (running) return running;
  if (Date.now() - lastScan < 30000) return;
  running = scanContent().then(result => { lastScan = Date.now(); return result; }).finally(() => { running = null; });
  return running;
}
module.exports = { scanContent, refreshContentCatalog, valuesAt };
