const mongoose = require('mongoose');
module.exports = mongoose.model('LanguageSettings', new mongoose.Schema({
  key: { type: String, default: 'languages', unique: true },
  periods: { type: [String], default: ['05:00','12:00','15:00','18:00','20:00'] },
  enabled: { type: Boolean, default: true },
  defaultLanguage: { type: String, enum: ['en', 'bn'], default: 'bn' },
}, { timestamps: true }));
