const mongoose = require('mongoose');
const Review = require('../models/Review');

async function migrateReviewIndex(collection = Review.collection) {
  const indexes = await collection.indexes();
  // Only replace the old compound constraint. Keep all review records.
  for (const index of indexes) {
    if (index.unique && index.key.user === 1 && index.key.targetType === 1 && index.key.target === 1 && Object.keys(index.key).length === 3 && !index.partialFilterExpression) {
      await collection.dropIndex(index.name);
    }
  }
  await collection.createIndex({ user: 1, targetType: 1, target: 1 }, {
    name: 'unique_registered_patient_review', unique: true,
    partialFilterExpression: { user: { $type: 'objectId' } },
  });
  console.log('Review index ready: independent guests; one review per signed-in patient/provider.');
}
if (require.main === module) {
  require('dotenv').config({ quiet: true });
  (async () => { try { await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false }); await migrateReviewIndex(); } finally { await mongoose.disconnect(); } })().catch(error => { console.error(error.message); process.exitCode = 1; });
}
module.exports = { migrateReviewIndex };
