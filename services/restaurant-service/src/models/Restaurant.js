const mongoose =
  require("mongoose");

const restaurantSchema =
  new mongoose.Schema(
    {
      ownerId: { type: Number, index: true },
      isOpen: { type: Boolean, default: true },
      name: {
        type: String,
        required: true,
        trim: true
      },

      address: {
        type: String,
        required: true,
        trim: true
      },

      cuisine: {
        type: String,
        default: "Indian"
      },

      cuisines: {
        type: [String],
        default: []
      },

      description: {
        type: String,
        default: ""
      },

      image: {
        type: String,
        default: ""
      },

      rating: {
        type: Number,
        min: 0,
        max: 5
      },

      priceForTwo: {
        type: Number,
        min: 0
      },

      deliveryTime: {
        type: Number,
        min: 1
      },

      offer: {
        type: String,
        default: ""
      },

      isPureVeg: {
        type: Boolean,
        default: false
      },

      seedKey: {
        type: String,
        unique: true,
        sparse: true
      }
    },

    {
      timestamps: true
    }
  );

restaurantSchema.index({ name: 1 });

module.exports =
  mongoose.model(
    "Restaurant",
    restaurantSchema
  );
