const assert = require('node:assert/strict');
const crypto = require('node:crypto');
process.loadEnvFile('.env.demo');
const base = process.env.TEST_API_URL || 'http://localhost:4000/api';
if (!process.env.DEMO_PASSWORD) throw new Error('Run npm run seed:local first');
async function request(path, token, method = 'GET', body, headers = {}) {
  const response = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) });
  return { status: response.status, ...(await response.json()) };
}
async function run() {
  const session = {};
  for (const role of ['admin', 'customer', 'restaurant', 'rider']) {
    const data = await request('/auth/login', null, 'POST', { email: `${role}@zaika.test`, password: process.env.DEMO_PASSWORD });
    assert.equal(data.status, 200, JSON.stringify(data)); session[role] = data.token;
  }
  const suffix = crypto.randomBytes(5).toString('hex');
  async function account(role) {
    const email = `${role}-${suffix}@zaika.test`, password = `Test-${suffix}-Password`;
    const data = await request('/auth/register', null, 'POST', { name: `Test ${role}`, email, password, role }); assert.equal(data.status, 201);
    const login = await request('/auth/login', null, 'POST', { email, password }); return { token: login.token, user: data.user };
  }
  assert.equal((await request('/auth/register', null, 'POST', { name: 'No', email: `admin-${suffix}@zaika.test`, password: 'VerySecurePassword1', role: 'admin' })).status, 400);
  const outsider = await account('customer'); const rival = await account('rider'); const owner = await account('restaurant');
  assert.equal((await request('/orders/available', rival.token)).status, 403);
  assert.equal((await request('/admin/users', session.customer)).status, 403);
  await request(`/admin/users/${rival.user.id}/approval`, session.admin, 'PATCH', { approved: true });
  await request(`/admin/users/${owner.user.id}/approval`, session.admin, 'PATCH', { approved: true });
  const restaurant = (await request('/restaurants/mine', session.restaurant)).restaurants[0];
  const foods = (await request(`/restaurants/${restaurant._id}/foods`)).foods;
  assert.equal((await request(`/restaurants/${restaurant._id}`, owner.token, 'PATCH', { isOpen: false })).status, 403);
  assert.equal((await request('/restaurants', null, 'POST', { name: 'No access', address: 'Somewhere' })).status, 401);
  const payload = { restaurantId: restaurant._id, items: [{ foodId: foods[0]._id, quantity: 1, price: .01 }], totalAmount: .01, deliveryAddress: 'Test address, Jaipur 302001', coupon: 'ZAIKA10' };
  const headers = { 'Idempotency-Key': crypto.randomUUID() };
  const first = await request('/orders', session.customer, 'POST', payload, headers); assert.equal(first.status, 201, JSON.stringify(first));
  const id = first.order.id; assert.ok(Number(first.order.total_amount) > .01);
  const repeat = await request('/orders', session.customer, 'POST', payload, headers); assert.equal(repeat.order.id, id);
  assert.equal((await request(`/orders/${id}`, outsider.token)).status, 404);
  assert.equal((await request(`/orders/${id}/status`, owner.token, 'PATCH', { status: 'ACCEPTED' })).status, 403);
  assert.equal((await request(`/orders/${id}/status`, session.customer, 'PATCH', { status: 'DELIVERED' })).status, 409);
  for (const status of ['ACCEPTED', 'PREPARING', 'READY']) assert.equal((await request(`/orders/${id}/status`, session.restaurant, 'PATCH', { status })).status, 200);
  assert.equal((await request(`/orders/${id}/cancel`, session.customer, 'PATCH', {})).status, 409);
  const available = await request('/orders/available', rival.token); assert.equal(available.orders.find(o => o.id === id).delivery_address, undefined);
  const claims = await Promise.all([request(`/orders/${id}/claim`, session.rider, 'POST', {}), request(`/orders/${id}/claim`, rival.token, 'POST', {})]);
  assert.deepEqual(claims.map(c => c.status).sort(), [200, 409]);
  const winner = claims[0].status === 200 ? session.rider : rival.token;
  const loser = claims[0].status === 200 ? rival.token : session.rider;
  assert.equal((await request(`/tracking/${id}`, loser, 'PUT', { latitude: 26.91, longitude: 75.78, accuracy: 15 })).status, 404);
  assert.equal((await request(`/tracking/${id}`, winner, 'PUT', { latitude: 120, longitude: 75, accuracy: 5 })).status, 400);
  assert.equal((await request(`/tracking/${id}`, winner, 'PUT', { latitude: 26.91, longitude: 75.78, accuracy: 15 })).status, 200);
  assert.equal((await request(`/tracking/${id}`, outsider.token)).status, 404);
  assert.equal((await request(`/tracking/${id}`, session.customer)).location.latitude, 26.91);
  for (const status of ['PICKED_UP', 'DELIVERED']) assert.equal((await request(`/orders/${id}/status`, winner, 'PATCH', { status })).status, 200);
  assert.equal((await request(`/tracking/${id}`, session.customer)).location, null);
  assert.equal((await request(`/tracking/${id}`, winner, 'PUT', { latitude: 26, longitude: 75, accuracy: 5 })).status, 403);
  const final = await request(`/orders/${id}`, session.customer); assert.equal(final.history.at(-1).status, 'DELIVERED');
  const cancel = await request('/orders', session.customer, 'POST', payload, { 'Idempotency-Key': crypto.randomUUID() });
  assert.equal((await request(`/orders/${cancel.order.id}/cancel`, session.customer, 'PATCH', {})).status, 200);
  await request(`/admin/users/${rival.user.id}/approval`, session.admin, 'PATCH', { approved: false });
  assert.equal((await request('/orders/available', rival.token)).status, 403);
  console.log('PASS: real services — roles, approvals/revocation, ownership, authoritative pricing, idempotency, cancellation, competing rider claims, tracking privacy and complete delivery lifecycle.');
}
run().catch(err => { console.error(err); process.exitCode = 1; });
