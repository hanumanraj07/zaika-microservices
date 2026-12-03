const mongoose =
  require("mongoose");

const foodSchema =
  new mongoose.Schema(
    {
      available: { type: Boolean, default: true },
      restaurantId: {
        type:
          mongoose.Schema.Types.ObjectId,

        ref: "Restaurant",

        required: true
      },

      name: {
        type: String,
        required: true,
        trim: true
      },

      price: {
        type: Number,
        required: true,
        min: 0
      },

      category: {
        type: String,
        default: "Menu"
      },

      description: {
        type: String,
        default: ""
      },

      image: {
        type: String,
        default: ""
      },

      isVeg: {
        type: Boolean,
        default: true
      },

      isBestseller: {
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

foodSchema.index({ restaurantId: 1, category: 1 });

module.exports =
  mongoose.model(
    "Food",
    foodSchema
  );
