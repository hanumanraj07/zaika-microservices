const { fail } = require('@zaika/platform');
const transitions = { PLACED: ['ACCEPTED', 'REJECTED', 'CANCELLED'], ACCEPTED: ['PREPARING'], PREPARING: ['READY'], READY: ['PICKED_UP'], PICKED_UP: ['DELIVERED'] };
function canRead(user, order) {
  return user.role === 'admin' || (user.role === 'customer' && user.id === order.user_id) || (user.role === 'restaurant' && user.id === order.restaurant_owner_id) || (user.role === 'rider' && user.id === order.rider_id);
}
function authorizeTransition(user, order, status) {
  if (!transitions[order.status]?.includes(status)) throw fail(409, 'Order status has changed or this transition is not allowed');
  const permitted = user.role === 'customer' ? order.user_id === user.id && status === 'CANCELLED'
    : user.role === 'restaurant' ? order.restaurant_owner_id === user.id && ['ACCEPTED', 'REJECTED', 'PREPARING', 'READY'].includes(status)
    : user.role === 'rider' ? order.rider_id === user.id && ['PICKED_UP', 'DELIVERED'].includes(status)
    : false;
  if (!permitted) throw fail(403, 'You cannot change this order');
}
function priceOrder(items, foods, coupon = '') {
  if (!Array.isArray(items) || items.length < 1 || items.length > 50) throw fail(400, 'Choose between 1 and 50 menu items');
  if (coupon && coupon !== 'ZAIKA10') throw fail(400, 'Invalid coupon');
  const seen = new Set();
  const priced = items.map(item => {
    const food = foods.find(f => String(f._id) === item.foodId);
    if (!food || food.available === false || seen.has(item.foodId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20) throw fail(400, 'An item is unavailable or its quantity is invalid');
    seen.add(item.foodId);
    return { foodId: item.foodId, name: food.name, price: Number(food.price), quantity: item.quantity };
  });
  const subtotal = priced.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
  const delivery = subtotal >= 49900 ? 0 : 3500;
  const tax = Math.round(subtotal * .05);
  const discount = coupon ? Math.round(subtotal * .1) : 0;
  return { items: priced, total: (subtotal + delivery + tax - discount) / 100, breakdown: { subtotal: subtotal / 100, delivery: delivery / 100, tax: tax / 100, discount: discount / 100 } };
}
module.exports = { canRead, authorizeTransition, priceOrder, transitions };
