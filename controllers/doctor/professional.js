const Doctor = require("../../models/Doctor");

// --- Update Professional Info ---
const updateProfessional = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const {
      allDegrees,
      position,
      department,
      field,
      consultationFee,
      consultationFeeNew,
      status,
      order,
      licenseNumber,
      nidNumber,
    } = req.body;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) return res.status(404).json({ message: "Doctor not found" });

    if (req.body.verified !== undefined && typeof req.body.verified !== "boolean") return res.status(400).json({ message: "Verified must be a boolean" });
    const prof = doctor.professional || (doctor.professional = {});

    const updates = { verified: req.body.verified, allDegrees, position, department, field, consultationFee, consultationFeeNew, status, order, licenseNumber, nidNumber };
    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined) prof[key] = value;
    });
    for (const field of ["languages", "services", "conditionsTreated", "telemedicine", "featured", "totalPatients"]) {
      if (req.body[field] !== undefined) doctor[field] = req.body[field];
    }

    await doctor.save();

    return res.status(200).json({
      message: "Professional details updated successfully",
      professional: doctor.professional,
    });
  } catch (error) {
    console.error("Error updating professional details:", error);

    // Handle duplicate licenseNumber/nidNumber
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({
        message: `Duplicate value for ${field}. It must be unique.`,
      });
    }

    return res.status(500).json({ message: "Server error" });
  }
};

module.exports = { updateProfessional };
