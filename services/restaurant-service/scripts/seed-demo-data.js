const crypto = require("crypto");
const path = require("path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");

dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../delivery-service/.env") });

const Restaurant = require("../src/models/Restaurant");
const Food = require("../src/models/Food");
const createRiderSchema = require("../../delivery-service/src/models/createRiderSchema");

const RESTAURANT_COUNT = 200;
const FOODS_PER_RESTAURANT = 150;
const RIDER_COUNT = 100;
const WRITE_BATCH_SIZE = 500;
const DELIVERY_DB_NAME = process.env.DELIVERY_DB_NAME || "zomato_delivery";

const cities = [
  { name: "Ahmedabad", neighborhoods: ["Navrangpura", "Prahlad Nagar", "Maninagar", "Satellite"], latitude: 23.0225, longitude: 72.5714 },
  { name: "Mumbai", neighborhoods: ["Bandra", "Andheri", "Powai", "Dadar"], latitude: 19.076, longitude: 72.8777 },
  { name: "Bengaluru", neighborhoods: ["Indiranagar", "Koramangala", "Whitefield", "Jayanagar"], latitude: 12.9716, longitude: 77.5946 },
  { name: "Delhi", neighborhoods: ["Saket", "Dwarka", "Rohini", "Karol Bagh"], latitude: 28.6139, longitude: 77.209 },
  { name: "Hyderabad", neighborhoods: ["Madhapur", "Gachibowli", "Banjara Hills", "Kukatpally"], latitude: 17.385, longitude: 78.4867 },
  { name: "Pune", neighborhoods: ["Koregaon Park", "Baner", "Kothrud", "Viman Nagar"], latitude: 18.5204, longitude: 73.8567 },
  { name: "Jaipur", neighborhoods: ["Malviya Nagar", "Vaishali Nagar", "C-Scheme", "Mansarovar"], latitude: 26.9124, longitude: 75.7873 },
  { name: "Chennai", neighborhoods: ["Adyar", "T. Nagar", "Velachery", "Anna Nagar"], latitude: 13.0827, longitude: 80.2707 }
];

const restaurantNames = [
  "Saffron House", "Spice Route", "The Tandoor Table", "Curry Leaf Kitchen",
  "Masala Junction", "Copper Chimney", "The Biryani Room", "Urban Thali",
  "Pepper & Plate", "Tadka Stories", "The Hungry Tuk Tuk", "Mango Tree Cafe",
  "Chilli & Chaat", "Royal Rasoi", "The Naan Stop", "Cinnamon Kitchen",
  "Little Lotus", "Grain & Griddle", "Dosa District", "The Curry Chapter"
];

const cuisines = [
  "North Indian", "South Indian", "Biryani", "Chinese", "Continental",
  "Pizza", "Burgers", "Gujarati", "Punjabi", "Mughlai"
];

const restaurantPhotos = [
  "photo-1517248135467-4c7edcad34c4",
  "photo-1555396273-367ea4eb4db5",
  "photo-1514933651103-005eec06c04b",
  "photo-1552566626-52f8b828add9",
  "photo-1414235077428-338989a2e8c0",
  "photo-1559339352-11d035aa65de",
  "photo-1515003197210-e0cd7184f8b5",
  "photo-1559329007-40df8a9345d8"
];

const vegFoods = [
  { name: "Paneer Tikka", category: "Starters", price: 260, description: "Char-grilled paneer with peppers and house spices." },
  { name: "Hara Bhara Kebab", category: "Starters", price: 220, description: "Crisp spinach and green-pea patties with chutney." },
  { name: "Corn Cheese Balls", category: "Starters", price: 210, description: "Golden corn and cheese bites with a creamy centre." },
  { name: "Tandoori Mushroom", category: "Starters", price: 250, description: "Tender mushrooms marinated and roasted in the tandoor." },
  { name: "Veg Spring Roll", category: "Starters", price: 190, description: "Crispy rolls filled with seasoned garden vegetables." },
  { name: "Veg Biryani", category: "Rice & Biryani", price: 280, description: "Fragrant basmati rice layered with seasonal vegetables." },
  { name: "Paneer Butter Masala", category: "Main Course", price: 320, description: "Paneer simmered in a rich tomato and butter gravy." },
  { name: "Dal Makhani", category: "Main Course", price: 270, description: "Slow-cooked black lentils finished with cream and spices." },
  { name: "Chole Masala", category: "Main Course", price: 240, description: "Punjabi chickpeas cooked with warming whole spices." },
  { name: "Veg Kolhapuri", category: "Main Course", price: 290, description: "Mixed vegetables in a bold Kolhapuri masala." },
  { name: "Jeera Rice", category: "Rice & Biryani", price: 170, description: "Steamed basmati rice tempered with toasted cumin." },
  { name: "Veg Hakka Noodles", category: "Asian", price: 230, description: "Wok-tossed noodles with crisp vegetables and soy." },
  { name: "Margherita Pizza", category: "Pizza", price: 299, description: "Classic tomato, mozzarella and fresh basil." },
  { name: "Veg Cheese Burger", category: "Burgers & Rolls", price: 220, description: "A crunchy veggie patty with cheese and house sauce." },
  { name: "Masala Dosa", category: "South Indian", price: 190, description: "Crisp dosa filled with spiced potato, served with sambar." }
];

const nonVegFoods = [
  { name: "Chicken Tikka", category: "Starters", price: 320, description: "Tandoor-roasted chicken with a smoky yoghurt marinade." },
  { name: "Chicken 65", category: "Starters", price: 290, description: "Crispy spiced chicken tossed with curry leaves." },
  { name: "Fish Tikka", category: "Starters", price: 360, description: "Fresh fish pieces grilled with citrus and house spices." },
  { name: "Crispy Prawns", category: "Starters", price: 390, description: "Golden prawns with a light pepper seasoning." },
  { name: "Butter Chicken", category: "Main Course", price: 380, description: "Tandoori chicken in a silky tomato-butter gravy." },
  { name: "Chicken Dum Biryani", category: "Rice & Biryani", price: 350, description: "Dum-cooked basmati rice with aromatic chicken masala." },
  { name: "Mutton Rogan Josh", category: "Main Course", price: 430, description: "Slow-braised mutton in a fragrant Kashmiri gravy." },
  { name: "Egg Curry", category: "Main Course", price: 240, description: "Boiled eggs in a homestyle onion-tomato curry." },
  { name: "Fish Curry", category: "Main Course", price: 360, description: "Fish simmered in a coastal coconut and spice gravy." },
  { name: "Chicken Hakka Noodles", category: "Asian", price: 290, description: "Wok-tossed noodles with chicken and crisp vegetables." },
  { name: "Chicken Cheese Burger", category: "Burgers & Rolls", price: 280, description: "Grilled chicken, cheese and crunchy lettuce in a soft bun." },
  { name: "Chicken Tikka Pizza", category: "Pizza", price: 390, description: "Tandoori chicken, peppers and mozzarella on a crisp base." },
  { name: "Chicken Seekh Roll", category: "Burgers & Rolls", price: 260, description: "Spiced chicken seekh wrapped with onions and mint chutney." },
  { name: "Chicken Fried Rice", category: "Rice & Biryani", price: 280, description: "Wok-fried rice with egg, chicken and spring onion." },
  { name: "Prawn Masala", category: "Main Course", price: 410, description: "Juicy prawns cooked in a tangy coastal masala." }
];

const foodStyles = [
  "Classic", "Chef's Special", "Smoky", "Homestyle", "Street-Style",
  "House Favourite", "Signature", "Spiced", "Garden Fresh", "Royal"
];

const imageUrl = (photoId, width) =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=${width}&q=80`;

const stableId = (seedKey) => {
  const bytes = crypto.createHash("sha256").update(seedKey).digest().subarray(0, 12);
  return new mongoose.Types.ObjectId(bytes);
};

const getRestaurantRecords = () =>
  Array.from({ length: RESTAURANT_COUNT }, (_, index) => {
    const number = index + 1;
    const seedKey = `demo-restaurant-${String(number).padStart(4, "0")}`;
    const city = cities[index % cities.length];
    const cuisine = cuisines[index % cuisines.length];
    const baseName = restaurantNames[index % restaurantNames.length];

    return {
      _id: stableId(seedKey),
      seedKey,
      name: `${baseName} ${String(number).padStart(3, "0")}`,
      address: `${city.neighborhoods[index % city.neighborhoods.length]}, ${city.name}`,
      cuisine,
      cuisines: [cuisine, cuisines[(index + 3) % cuisines.length]],
      description: `A neighbourhood favourite serving freshly prepared ${cuisine.toLowerCase()} dishes.`,
      image: imageUrl(restaurantPhotos[index % restaurantPhotos.length], 1000),
      rating: Number((3.8 + (index % 12) / 10).toFixed(1)),
      priceForTwo: 250 + ((index * 37) % 1200),
      deliveryTime: 20 + ((index * 7) % 36),
      offer: ["10% OFF", "15% OFF", "Flat ₹75 OFF", "Free dessert"][index % 4],
      isPureVeg: index % 10 === 0
    };
  });

const getFoodRecords = (restaurants) => {
  const records = [];

  restaurants.forEach((restaurant, restaurantIndex) => {
    const isPureVeg = restaurant.isPureVeg;
    const templates = isPureVeg ? vegFoods : [...vegFoods, ...nonVegFoods];
    const variantsPerTemplate = FOODS_PER_RESTAURANT / templates.length;

    for (let foodIndex = 0; foodIndex < FOODS_PER_RESTAURANT; foodIndex += 1) {
      const template = templates[foodIndex % templates.length];
      const variant = Math.floor(foodIndex / templates.length);
      const style = foodStyles[variant % foodStyles.length];
      const seedKey = `demo-food-${String(restaurantIndex + 1).padStart(4, "0")}-${String(foodIndex + 1).padStart(3, "0")}`;

      records.push({
        _id: stableId(seedKey),
        seedKey,
        restaurantId: restaurant._id,
        name: `${style} ${template.name}`,
        price: template.price + variant * 12 + ((restaurantIndex * 7 + foodIndex * 3) % 31),
        category: template.category,
        description: template.description,
        image: imageUrl(restaurantPhotos[(restaurantIndex + foodIndex) % restaurantPhotos.length], 500),
        isVeg: isPureVeg || templates === vegFoods || foodIndex % templates.length < vegFoods.length,
        isBestseller: foodIndex < 3 || foodIndex % 17 === 0
      });
    }

    if (!Number.isInteger(variantsPerTemplate)) {
      throw new Error(`Food dataset size is not evenly distributed for ${restaurant.seedKey}`);
    }
  });

  return records;
};

const getRiderRecords = () => {
  const firstNames = ["Aarav", "Aditi", "Arjun", "Diya", "Ishaan", "Kavya", "Meera", "Neel", "Riya", "Vivaan"];
  const lastNames = ["Shah", "Patel", "Mehta", "Rao", "Kapoor", "Iyer", "Joshi", "Nair", "Singh", "Desai"];
  const vehicles = ["Bike", "Scooter", "Bicycle"];
  const statuses = ["AVAILABLE", "AVAILABLE", "AVAILABLE", "ON_DELIVERY", "OFFLINE"];

  return Array.from({ length: RIDER_COUNT }, (_, index) => {
    const number = index + 1;
    const seedKey = `demo-rider-${String(number).padStart(4, "0")}`;
    const city = cities[index % cities.length];

    return {
      _id: stableId(seedKey),
      seedKey,
      name: `${firstNames[index % firstNames.length]} ${lastNames[Math.floor(index / firstNames.length) % lastNames.length]}`,
      email: `rider-${String(number).padStart(3, "0")}@delivery.example.invalid`,
      phone: `DEMO-RIDER-${String(number).padStart(4, "0")}`,
      city: city.name,
      vehicleType: vehicles[index % vehicles.length],
      vehicleNumber: `DEMO-${vehicles[index % vehicles.length].slice(0, 3).toUpperCase()}-${String(number).padStart(4, "0")}`,
      status: statuses[index % statuses.length],
      rating: Number((4 + (index % 10) / 10).toFixed(1)),
      completedDeliveries: 25 + ((index * 19) % 1500),
      location: {
        latitude: Number((city.latitude + ((index % 9) - 4) * 0.003).toFixed(6)),
        longitude: Number((city.longitude + ((index % 7) - 3) * 0.003).toFixed(6))
      }
    };
  });
};

const upsertRecords = async (model, records, label) => {
  for (let offset = 0; offset < records.length; offset += WRITE_BATCH_SIZE) {
    const batch = records.slice(offset, offset + WRITE_BATCH_SIZE);
    const operations = batch.map(({ _id, seedKey, ...fields }) => ({
      updateOne: {
        filter: { seedKey },
        update: {
          $set: { ...fields, seedKey },
          $setOnInsert: { _id }
        },
        upsert: true
      }
    }));

    await model.bulkWrite(operations, { ordered: false });
  }

  console.log(`Seeded ${records.length.toLocaleString()} ${label} records`);
};

const validateRecords = (restaurants, foods, riders) => {
  const foodCounts = new Map();
  for (const food of foods) {
    foodCounts.set(food.restaurantId.toString(), (foodCounts.get(food.restaurantId.toString()) || 0) + 1);
  }

  const invalidRestaurant = restaurants.find((restaurant) =>
    foodCounts.get(restaurant._id.toString()) !== FOODS_PER_RESTAURANT ||
    (restaurant.isPureVeg && foods.some((food) =>
      food.restaurantId.equals(restaurant._id) && !food.isVeg
    ))
  );
  if (
    restaurants.length !== RESTAURANT_COUNT ||
    foods.length !== RESTAURANT_COUNT * FOODS_PER_RESTAURANT ||
    riders.length !== RIDER_COUNT ||
    invalidRestaurant
  ) {
    throw new Error("Generated demo records failed count or menu validation");
  }
};

const main = async () => {
  const restaurants = getRestaurantRecords();
  const foods = getFoodRecords(restaurants);
  const riders = getRiderRecords();
  validateRecords(restaurants, foods, riders);

  if (process.argv.includes("--dry-run")) {
    console.log(
      `Validated ${restaurants.length} restaurants, ${foods.length.toLocaleString()} food items, and ${riders.length} delivery partners. No database changes made.`
    );
    return;
  }

  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is required in services/restaurant-service/.env");
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to configured MongoDB");

  const deliveryDb = mongoose.connection.useDb(DELIVERY_DB_NAME, { useCache: true });
  const Rider = deliveryDb.models.Rider || deliveryDb.model("Rider", createRiderSchema(mongoose));
  await Promise.all([Restaurant.init(), Food.init(), Rider.init()]);

  await upsertRecords(Restaurant, restaurants, "restaurants");
  await upsertRecords(Food, foods, "food items");
  await upsertRecords(Rider, riders, "delivery partners");

  const [restaurantCount, foodCount, riderCount] = await Promise.all([
    Restaurant.countDocuments({ seedKey: /^demo-restaurant-/ }),
    Food.countDocuments({ seedKey: /^demo-food-/ }),
    Rider.countDocuments({ seedKey: /^demo-rider-/ })
  ]);
  const expectedFoodCount = RESTAURANT_COUNT * FOODS_PER_RESTAURANT;

  if (
    restaurantCount !== RESTAURANT_COUNT ||
    foodCount !== expectedFoodCount ||
    riderCount !== RIDER_COUNT
  ) {
    throw new Error(
      `Seed verification failed: restaurants=${restaurantCount}, foods=${foodCount}, riders=${riderCount}`
    );
  }

  console.log(
    `Verified ${restaurantCount} restaurants, ${foodCount.toLocaleString()} food items, and ${riderCount} delivery partners`
  );
  console.log(`Delivery partner data is stored in the "${DELIVERY_DB_NAME}" database`);
};

main()
  .catch((error) => {
    console.error("Demo data seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
