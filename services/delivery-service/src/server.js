const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const riderRoutes = require("./routes/riderRoutes");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ service: "delivery-service", status: "OK" });
});

app.use("/api/riders", riderRoutes);

const startServer = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI must be set in services/delivery-service/.env");
  }

  try {
    await mongoose.connect(process.env.MONGO_URI, {
      dbName: process.env.DELIVERY_DB_NAME || "zomato_delivery"
    });
    console.log("Delivery Service connected to MongoDB");
    await app.listen(process.env.PORT || 5003);
    console.log(`Delivery Service running on port ${process.env.PORT || 5003}`);
  } catch (error) {
    console.error("Failed to start Delivery Service:", error.message);
    process.exitCode = 1;
  }
};

startServer();
