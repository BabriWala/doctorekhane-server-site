// ======================================
//  GET ALL BLOOD DONORS (with optional filters)

const BloodDonor = require("../../models/BloodDonor");

// ======================================
const getAllBloodDonors = async (req, res) => {
  try {
    const { bloodGroup, address, isActive, search } = req.query;

    // ✅ pagination params
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 100);
    const skip = (page - 1) * limit;

    const isAdmin = ["admin", "superadmin"].includes(req.user?.account?.role);
    let filter = isAdmin ? {} : { "donationInfo.isActive": true };

    if (bloodGroup) filter["basicInfo.bloodGroup"] = bloodGroup;
    if (address) {
      const regex = { $regex: String(address).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
      filter.$or = ["city", "address", "district", "street"].map(field => ({ ["address." + field]: regex }));
    }
    if (search) {
      const regex = { $regex: String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
      const searchConditions = [{ "basicInfo.firstName": regex }, { "basicInfo.middleName": regex }, { "basicInfo.lastName": regex }, { "address.city": regex }, { "address.address": regex }, { "address.district": regex }, { "address.street": regex }];
      filter.$and = [{ $or: searchConditions }];
    }
    if (isAdmin && isActive !== undefined)
      filter["donationInfo.isActive"] = isActive === "true";
    if (["now", "7days"].includes(req.query.availability)) {
      const cutoff = new Date(Date.now() + (req.query.availability === "7days" ? 7 : 0) * 86400000);
      filter.$and = [...(filter.$and || []), { $or: [{ "donationInfo.availableFrom": { $lte: cutoff } }, { "donationInfo.availableFrom": { $exists: false } }] }];
    }
    const sort = { recent: { "donationInfo.lastDonationDate": -1, _id: 1 }, donations: { "donationInfo.totalDonations": -1, _id: 1 }, location: { "address.city": 1, _id: 1 } }[req.query.sort] || { createdAt: -1, _id: 1 };

    // ✅ total count (before pagination)
    const [total, donors, locations] = await Promise.all([
      BloodDonor.countDocuments(filter),
      BloodDonor.find(filter).skip(skip).limit(limit).sort(sort),
      BloodDonor.distinct("address.city", { "donationInfo.isActive": true }),
    ]);

    res.status(200).json({
      success: true,
      donors,
      pagination: {
        totalItems: total,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        pageSize: limit,
      },
      filters: { locations: locations.filter(Boolean).sort() },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error });
  }
};

// ======================================
//  GET SINGLE BLOOD DONOR BY ID
// ======================================
const getBloodDonorById = async (req, res) => {
  try {
    const { donorId } = req.params;
    const isAdmin = ["admin", "superadmin"].includes(req.user?.account?.role);
    const donor = await BloodDonor.findOne({ _id: donorId, ...(!isAdmin ? { "donationInfo.isActive": true } : {}) });
    if (!donor) return res.status(404).json({ message: "Donor not found" });

    res.status(200).json({ success: true, donor });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error });
  }
};

// ======================================
//  GET DONORS BY BLOOD GROUP
// ======================================
const getBloodDonorsByBloodGroup = async (req, res) => {
  try {
    const { bloodGroup } = req.params;
    const donors = await BloodDonor.find({
      "basicInfo.bloodGroup": bloodGroup,
    });
    res.status(200).json({ count: donors.length, donors });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error });
  }
};

// ======================================
//  GET DONORS BY CITY
// ======================================
const getBloodDonorsByCity = async (req, res) => {
  try {
    const { city } = req.params;
    const donors = await BloodDonor.find({ "address.city": city, "donationInfo.isActive": true });
    res.status(200).json({ count: donors.length, donors });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error });
  }
};

// ======================================
//  GET ACTIVE DONORS
// ======================================
const getActiveBloodDonors = async (req, res) => {
  try {
    const donors = await BloodDonor.find({ "donationInfo.isActive": true });
    res.status(200).json({ count: donors.length, donors });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", error });
  }
};

module.exports = {
  getAllBloodDonors,
  getBloodDonorById,
  getBloodDonorsByBloodGroup,
  getBloodDonorsByCity,
  getActiveBloodDonors,
};
