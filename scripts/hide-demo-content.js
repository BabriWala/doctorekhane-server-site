const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const Hospital = require('../models/Hospital');
const BloodDonor = require('../models/BloodDonor');
const Ambulance = require('../models/Ambulance');
const Review = require('../models/Review');
const Blog = require('../models/Blog');

// Reversible and idempotent: only explicit seed markers and the reported sample review.
async function hideDemoContent() {
  const demoEmail = /\.demo@doctorekhane\.com$/i;
  const results = await Promise.all([
    Doctor.updateMany({ $or: [{ 'personalDetails.email': demoEmail }, { 'professional.licenseNumber': /^DEMO-BMDC-/ }] }, { $set: { 'professional.status': 'Inactive' } }),
    Hospital.updateMany({ 'basicInfo.registrationNumber': /^DEMO-HOSP-/ }, { $set: { 'basicInfo.status': 'Inactive' } }),
    BloodDonor.updateMany({ 'contact.email': demoEmail }, { $set: { 'donationInfo.isActive': false } }),
    Ambulance.updateMany({ 'contact.email': demoEmail }, { $set: { hiddenDemo: true, 'availability.isAvailable': false } }),
  ]);
  const demoFilter = { $or: [
    { patientName: 'Rahim Uddin', comment: 'The consultation was detailed, respectful and easy to understand.', title: 'Very caring service', moderatedAt: { $exists: false } },
    { patientName: /^Nayem$/i, comment: /^a for apple[\s\S]*b for ball[\s\S]*d for dog\s*\.?$/i },
  ] };
  const seedPosts = await Blog.find({ slug: /^health-guide-\d{2}$/ }).select("content summary").lean();
  const suffix = "\n\nস্বাস্থ্যসংক্রান্ত সিদ্ধান্ত ব্যক্তিভেদে আলাদা হতে পারে। কোনো উপসর্গ চলতে থাকলে নিবন্ধিত চিকিৎসকের পরামর্শ নিন। জরুরি লক্ষণ দেখা দিলে নিকটস্থ জরুরি বিভাগে যোগাযোগ করুন।";
  const untouched = seedPosts.filter(post => post.content === post.summary + suffix).map(post => post._id);
  await Blog.updateMany({ _id: { $in: untouched } }, { $set: { status: 'draft' } });
  const reviews = await Review.find(demoFilter).select('target targetType').lean();
  await Review.updateMany(demoFilter, { $set: { status: 'rejected', verified: false } });
  for (const review of reviews) {
    const [stats] = await Review.aggregate([{ $match: { target: review.target, targetType: review.targetType, status: 'approved' } }, { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } }]);
    const prefix = review.targetType === 'Doctor' ? '' : 'basicInfo.';
    await (review.targetType === 'Doctor' ? Doctor : Hospital).updateOne({ _id: review.target }, { $set: { [prefix + 'ratingAverage']: Number((stats?.average || 0).toFixed(1)), [prefix + 'reviewCount']: stats?.count || 0 } });
  }
  console.log(JSON.stringify({ hiddenDemoRecords: results.reduce((sum, item) => sum + item.modifiedCount, 0), rejectedDemoReviews: reviews.length }));
}
if (require.main === module) {
  require('dotenv').config({ quiet: true });
  (async () => { try { await mongoose.connect(process.env.MONGODB_URI); await hideDemoContent(); } finally { await mongoose.disconnect(); } })().catch(error => { console.error(error.message); process.exitCode = 1; });
}
module.exports = { hideDemoContent };
