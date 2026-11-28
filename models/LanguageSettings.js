const mongoose = require('mongoose');
module.exports = mongoose.model('LanguageSettings', new mongoose.Schema({
  key: { type: String, default: 'languages', unique: true },
  enabled: { type: Boolean, default: true },
  defaultLanguage: { type: String, enum: ['en', 'bn'], default: 'bn' },
}, { timestamps: true }));
