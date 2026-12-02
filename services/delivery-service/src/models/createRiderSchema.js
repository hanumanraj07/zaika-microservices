module.exports = (mongoose) => {
  const riderSchema = new mongoose.Schema(
    {
      name: {
        type: String,
        required: true,
        trim: true
      },

      email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
      },

      phone: {
        type: String,
        required: true,
        trim: true
      },

      city: {
        type: String,
        required: true,
        trim: true
      },

      vehicleType: {
        type: String,
        enum: ["Bike", "Scooter", "Bicycle"],
        required: true
      },

      vehicleNumber: {
        type: String,
        required: true,
        trim: true
      },

      status: {
        type: String,
        enum: ["AVAILABLE", "ON_DELIVERY", "OFFLINE"],
        default: "OFFLINE"
      },

      rating: {
        type: Number,
        min: 0,
        max: 5,
        default: 5
      },

      completedDeliveries: {
        type: Number,
        min: 0,
        default: 0
      },

      location: {
        latitude: Number,
        longitude: Number
      },

      seedKey: {
        type: String,
        unique: true,
        sparse: true
      }
    },
    { timestamps: true }
  );

  riderSchema.index({ city: 1, status: 1 });
  return riderSchema;
};
