const mongoose = require("mongoose");
const Blog = require("../models/Blog");

async function migrateBlogOrder() {
  const last = await Blog.findOne({ order: { $type: "number" } }).sort({ order: -1 }).select("order").lean();
  let order = last?.order || 0;
  const posts = await Blog.find({ $or: [{ order: { $exists: false } }, { order: null }] }).sort({ featured: -1, publishedAt: -1, createdAt: -1, _id: 1 }).select("_id").lean();
  for (const post of posts) {
    await Blog.updateOne({ _id: post._id, $or: [{ order: { $exists: false } }, { order: null }] }, { $set: { order: ++order } });
  }
  console.log(`Initialized display order for ${posts.length} blog posts`);
}

if (require.main === module) {
  require("dotenv").config({ quiet: true });
  (async () => {
    try { await mongoose.connect(process.env.MONGODB_URI); await migrateBlogOrder(); }
    finally { await mongoose.disconnect(); }
  })().catch(error => { console.error(error.message); process.exitCode = 1; });
}
module.exports = { migrateBlogOrder };
