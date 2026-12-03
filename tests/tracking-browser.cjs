const { chromium } = require('@playwright/test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
process.loadEnvFile('.env.demo');
async function api(path, token, method = 'GET', body, headers = {}) {
  const response = await fetch(`http://localhost:4000/api${path}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const data = await response.json(); assert.ok(response.ok, JSON.stringify(data)); return data;
}
async function run() {
  const sessions = {};
  for (const role of ['customer', 'restaurant', 'rider']) sessions[role] = await api('/auth/login', null, 'POST', { email: `${role}@zaika.test`, password: process.env.DEMO_PASSWORD });
  const restaurant = (await api('/restaurants/mine', sessions.restaurant.token)).restaurants[0];
  const food = (await api(`/restaurants/${restaurant._id}/foods`)).foods[0];
  const { order } = await api('/orders', sessions.customer.token, 'POST', { restaurantId: restaurant._id, items: [{ foodId: food._id, quantity: 1 }], deliveryAddress: 'GPS browser test, Jaipur 302001' }, { 'Idempotency-Key': crypto.randomUUID() });
  for (const status of ['ACCEPTED', 'PREPARING', 'READY']) await api(`/orders/${order.id}/status`, sessions.restaurant.token, 'PATCH', { status });
  await api(`/orders/${order.id}/claim`, sessions.rider.token, 'POST', {});
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const riderContext = await browser.newContext({ viewport: { width: 390, height: 844 }, geolocation: { latitude: 26.9124, longitude: 75.7873 }, permissions: ['geolocation'] });
    await riderContext.addInitScript(session => { sessionStorage.setItem('zaika_token', session.token); sessionStorage.setItem('zaika_user', JSON.stringify(session.user)); }, sessions.rider);
    const riderPage = await riderContext.newPage(); await riderPage.goto('http://localhost:4000');
    const card = riderPage.locator('.job-card').filter({ has: riderPage.locator('.job-top .eyebrow', { hasText: new RegExp(`^ORDER #${order.id}$`) }) });
    await card.getByRole('button', { name: 'Share live location', exact: true }).click();
    await card.getByText(/Location shared at/).waitFor();
    assert.equal(await riderPage.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await riderPage.screenshot({ path: 'artifacts/zaika-rider-mobile.png', fullPage: true });
    const customerContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await customerContext.addInitScript(session => { sessionStorage.setItem('zaika_token', session.token); sessionStorage.setItem('zaika_user', JSON.stringify(session.user)); }, sessions.customer);
    const customerPage = await customerContext.newPage(); await customerPage.goto('http://localhost:4000');
    await customerPage.locator('.mobile-nav').getByRole('button', { name: 'Orders', exact: true }).click();
    await customerPage.getByText('Your rider is on the map').first().waitFor();
    await customerPage.locator('.leaflet-container').first().waitFor();
    const location = await api(`/tracking/${order.id}`, sessions.customer.token);
    assert.equal(location.location.latitude, 26.9124);
    await customerPage.screenshot({ path: 'artifacts/zaika-tracking-mobile.png', fullPage: true });
    await card.getByRole('button', { name: 'Confirm pickup', exact: true }).click();
    await card.getByRole('button', { name: 'Mark delivered · cash collected', exact: true }).click();
    await customerPage.getByText('Your rider is on the map').waitFor({ state: 'hidden', timeout: 15000 });
    console.log('PASS: rider permission-based GPS capture, protected persistence, customer live map on mobile, pickup/delivery and automatic tracking stop (simulated device coordinates).');
    await riderContext.close(); await customerContext.close();
  } finally { await browser.close(); }
}
run().catch(err => { console.error(err); process.exit(1); });
