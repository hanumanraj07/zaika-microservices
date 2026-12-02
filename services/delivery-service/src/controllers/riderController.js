const mongoose = require("mongoose");
const Rider = require("../models/Rider");

const RIDER_STATUSES = ["AVAILABLE", "ON_DELIVERY", "OFFLINE"];
const RIDER_FIELDS = "name city vehicleType status rating completedDeliveries createdAt";

const getRiders = async (req, res) => {
  try {
    const filter = {};
    const city = typeof req.query.city === "string" ? req.query.city.trim() : "";
    const status = typeof req.query.status === "string" ? req.query.status.toUpperCase() : "";

    if (city) filter.city = new RegExp(`^${city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    if (status && !RIDER_STATUSES.includes(status)) {
      return res.status(400).json({
        message: `status must be one of: ${RIDER_STATUSES.join(", ")}`
      });
    }
    if (status) filter.status = status;

    const requestedLimit = Number.parseInt(req.query.limit, 10);
    const requestedPage = Number.parseInt(req.query.page, 10);
    const limit = Number.isInteger(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 100) : 50;
    const page = Number.isInteger(requestedPage) ? Math.max(requestedPage, 1) : 1;
    const [riders, total] = await Promise.all([
      Rider.find(filter)
        .select(RIDER_FIELDS)
        .sort({ name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Rider.countDocuments(filter)
    ]);

    res.json({
      riders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Failed to load delivery partners:", error.message);
    res.status(500).json({ message: "Failed to load delivery partners" });
  }
};

const getRiderById = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: "Invalid delivery partner ID" });
  }

  try {
    const rider = await Rider.findById(req.params.id)
      .select(RIDER_FIELDS)
      .lean();

    if (!rider) {
      return res.status(404).json({ message: "Delivery partner not found" });
    }
    res.json({ rider });
  } catch (error) {
    console.error("Failed to load delivery partner:", error.message);
    res.status(500).json({ message: "Failed to load delivery partner" });
  }
};

module.exports = { getRiders, getRiderById };
