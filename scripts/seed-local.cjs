// Only targets the explicitly configured environment; local Compose opts in.
if (process.env.ALLOW_DEMO_SEED !== 'true' || !process.env.DEMO_PASSWORD) throw new Error('Set ALLOW_DEMO_SEED=true and DEMO_PASSWORD to seed a disposable environment');
const { pool, connectDB } = require('../services/user-order-service/src/config/db');
const { createRequire } = require('node:module');
const bcrypt = createRequire(require.resolve('../services/user-order-service/package.json'))('bcryptjs');
const mongoose = createRequire(require.resolve('../services/restaurant-service/package.json'))('mongoose');
const Restaurant = require('../services/restaurant-service/src/models/Restaurant');
const Food = require('../services/restaurant-service/src/models/Food');
async function seed() {
  await connectDB(); await mongoose.connect(process.env.MONGO_URI);
  const password = await bcrypt.hash(process.env.DEMO_PASSWORD, 12);
  let owner;
  for (const role of ['admin', 'customer', 'restaurant', 'rider']) {
    const { rows } = await pool.query('INSERT INTO users(name,email,password,role,approved) VALUES($1,$2,$3,$4,true) ON CONFLICT(email) DO UPDATE SET password=$3 RETURNING id', [`Zaika ${role}`, `${role}@zaika.test`, password, role]);
    if (role === 'restaurant') owner = rows[0].id;
  }
  const places = [
    ['The Saffron Table', 'North Indian', 'photo-1585937421612-70a008356fbe', 'Hand-ground spices. Slow-cooked comfort.'],
    ['Dough & Co.', 'Pizza', 'photo-1579751626657-72bc17010498', 'Wood-fired pizzas with a little extra soul.'],
    ['Biryani Stories', 'Biryani', 'photo-1589302168068-964664d93dc0', 'Every fragrant layer tells a story.'],
    ['Green Bowl Kitchen', 'Healthy · Vegetarian', 'photo-1546069901-ba9599a7e63c', 'Feel-good bowls, fresh from the kitchen.'],
    ['Burger Theory', 'Burger', 'photo-1568901346375-23c9450c58cd', 'Big bites. Bold flavours.'],
    ['Dosa & Filter', 'South Indian · Dosa', 'photo-1589301760014-d929f3979dbc', 'Crisp dosas and proper filter coffee.'],
    ['The Sweet Spot', 'Desserts', 'photo-1551024506-0bccd828d307', 'A sweet little finish to your day.'],
    ['Everyday Thali', 'Thali · Gujarati', 'photo-1546833999-b9f581a1996d', 'A generous plate of home.'],
    ['Roll House', 'Rolls', 'photo-1626700051175-6818013e1d4f', 'Your favourites, all wrapped up.']
  ];
  const menus = [
    [['Paneer Tikka', 249], ['Dal Makhani', 229], ['Butter Naan', 59]],
    [['Margherita Pizza', 299], ['Garden Fresh Pizza', 349], ['Garlic Bread', 149]],
    [['Hyderabadi Veg Biryani', 279], ['Paneer Dum Biryani', 319], ['Raita', 59]],
    [['Harvest Bowl', 249], ['Paneer Protein Bowl', 299], ['Citrus Salad', 199]],
    [['Classic Veg Burger', 179], ['Smoky Paneer Burger', 229], ['Crispy Fries', 99]],
    [['Masala Dosa', 149], ['Ghee Roast Dosa', 169], ['Filter Coffee', 69]],
    [['Chocolate Brownie', 139], ['Gulab Jamun', 99], ['Vanilla Cheesecake', 219]],
    [['Gujarati Thali', 249], ['Deluxe Thali', 329], ['Sweet Lassi', 89]],
    [['Paneer Kathi Roll', 179], ['Aloo Tikki Roll', 139], ['Masala Lemonade', 79]]
  ];
  for (const [index, [name, cuisine, photo, description]] of places.entries()) {
    const restaurant = await Restaurant.findOneAndUpdate({ seedKey: `zaika-local-${index}` }, {
      name, cuisine, description, ownerId: owner, address: `${index + 12}, C-Scheme, Jaipur`, image: `/images/${photo}.jpg`, rating: 4.2 + (index % 5) / 10, priceForTwo: 400 + index * 30, deliveryTime: 25 + index * 2, isPureVeg: true, isOpen: true, offer: '10% OFF · ZAIKA10'
    }, { upsert: true, new: true });
    for (const [i, [dish, price]] of menus[index].entries()) await Food.findOneAndUpdate({ seedKey: `zaika-local-${index}-${i}` }, { restaurantId: restaurant._id, name: dish, price, category: i === 2 ? 'Sides & extras' : 'House favourites', description: 'Freshly prepared with our kitchen’s signature spices and a whole lot of care.', image: restaurant.image, isVeg: true, isBestseller: i === 0, available: true }, { upsert: true });
  }
  console.log('Local demo ready: 4 accounts, 9 restaurants and 27 menu items. Credentials are in .env.demo on your host.');
}
seed().catch(err => { console.error(err.message); process.exitCode = 1; }).finally(async () => { await pool.end(); await mongoose.disconnect(); });
