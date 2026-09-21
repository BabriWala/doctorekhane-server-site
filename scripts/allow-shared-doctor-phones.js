const mongoose = require("mongoose");
const Doctor = require("../models/Doctor");

// Removing unique from the schema does not remove an existing MongoDB index.
async function allowSharedDoctorPhones(collection) {
  const indexes = await collection.indexes();
  for (const index of indexes) {
    if (index.unique && Object.keys(index.key).length === 1 && index.key["personalDetails.phone"]) {
      await collection.dropIndex(index.name);
      console.log(`Removed doctor phone uniqueness index: ${index.name}`);
    }
  }
}

if (require.main === module) {
  require("dotenv").config({ quiet: true });
  (async () => {
    try {
      await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false });
      await allowSharedDoctorPhones(Doctor.collection);
    } finally {
      await mongoose.disconnect();
    }
  })().catch(error => { console.error(error.message); process.exitCode = 1; });
}

module.exports = { allowSharedDoctorPhones };
