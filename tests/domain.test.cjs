const { test } = require('node:test');
const assert = require('node:assert/strict');
const { priceOrder, authorizeTransition, canRead } = require('../services/user-order-service/src/domain');
const menu = [{ _id: 'food-a', name: 'Thali', price: 249 }, { _id: 'food-b', name: 'Sold out', price: 100, available: false }];
test('checkout ignores client prices and calculates coupon and fees in paise', () => {
  const result = priceOrder([{ foodId: 'food-a', quantity: 2, price: .01 }], menu, 'ZAIKA10');
  assert.equal(result.total, 508.1); assert.equal(result.items[0].price, 249);
});
test('invalid quantities, duplicate IDs and unavailable items cannot be purchased', () => {
  for (const quantity of [0, -1, 1.5, 21, '1']) assert.throws(() => priceOrder([{ foodId: 'food-a', quantity }], menu));
  assert.throws(() => priceOrder([{ foodId: 'food-b', quantity: 1 }], menu));
  assert.throws(() => priceOrder([{ foodId: 'food-a', quantity: 1 }, { foodId: 'food-a', quantity: 1 }], menu));
});
test('only the restaurant owner can prepare; customer cannot skip delivery stages', () => {
  const order = { status: 'ACCEPTED', user_id: 1, restaurant_owner_id: 2, rider_id: 3 };
  assert.doesNotThrow(() => authorizeTransition({ id: 2, role: 'restaurant' }, order, 'PREPARING'));
  assert.throws(() => authorizeTransition({ id: 4, role: 'restaurant' }, order, 'PREPARING'));
  assert.throws(() => authorizeTransition({ id: 1, role: 'customer' }, order, 'DELIVERED'));
  assert.equal(canRead({ id: 4, role: 'customer' }, order), false);
});
test('cancellation and delivery are constrained by current state and assignment', () => {
  const order = { status: 'PLACED', user_id: 1, restaurant_owner_id: 2, rider_id: 3 };
  assert.doesNotThrow(() => authorizeTransition({ id: 1, role: 'customer' }, order, 'CANCELLED'));
  assert.throws(() => authorizeTransition({ id: 1, role: 'customer' }, { ...order, status: 'PREPARING' }, 'CANCELLED'));
  assert.throws(() => authorizeTransition({ id: 4, role: 'rider' }, { ...order, status: 'READY' }, 'PICKED_UP'));
  assert.doesNotThrow(() => authorizeTransition({ id: 3, role: 'rider' }, { ...order, status: 'PICKED_UP' }, 'DELIVERED'));
});
