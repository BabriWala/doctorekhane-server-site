const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  key: { type: String, unique: true, required: true },
  source: { type: String, required: true },
  scope: { type: String, enum: ['interface', 'content'], required: true },
  contexts: [String],
  published: { type: Boolean, default: false },
  en: { type: String, default: '' },
  bn: { type: String, default: '' },
  edited: { en: { type: Boolean, default: false }, bn: { type: Boolean, default: false } },
  revision: { type: Number, default: 0 },
}, { timestamps: true });
module.exports = mongoose.model('Translation', schema);
