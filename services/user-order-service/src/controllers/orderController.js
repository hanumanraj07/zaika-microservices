const { pool } = require('../config/db');
const { fail } = require('@zaika/platform');
const { canRead, authorizeTransition, priceOrder } = require('../domain');
async function catalog(path) {
 const response = await fetch(`${process.env.RESTAURANT_SERVICE_URL || 'http://localhost:5002'}/api/restaurants${path}`, { signal:AbortSignal.timeout(5000) });
 if (!response.ok) throw fail(response.status === 404 ? 404 : 503, 'Restaurant is unavailable');
 return response.json();
}
async function event(client, order, actor) {
 await client.query('INSERT INTO order_events(order_id,actor_id,status) VALUES($1,$2,$3)', [order.id,actor,order.status]);
 await client.query('INSERT INTO outbox(event) VALUES($1)', [JSON.stringify({type:'order.updated',orderId:order.id,restaurantId:order.restaurant_id,status:order.status})]);
}
async function transaction(action) {
 const client = await pool.connect();
 try { await client.query('BEGIN'); const result = await action(client); await client.query('COMMIT'); return result; }
 catch (err) { await client.query('ROLLBACK'); throw err; } finally { client.release(); }
}
exports.createOrder = async (req,res) => {
 const { restaurantId,items,deliveryAddress,coupon } = req.body;
 const key = req.headers['idempotency-key'];
 if (!/^[a-zA-Z0-9-]{16,100}$/.test(key || '') || typeof restaurantId !== 'string' || !/^[a-f\d]{24}$/i.test(restaurantId) || typeof deliveryAddress !== 'string' || deliveryAddress.trim().length < 10 || deliveryAddress.length > 500) throw fail(400,'A valid request key, restaurant and full delivery address are required');
 const previous = await pool.query('SELECT * FROM orders WHERE user_id=$1 AND idempotency_key=$2',[req.user.id,key]);
 if (previous.rows[0]) return res.json({order:previous.rows[0]});
 const [{restaurant},{foods}] = await Promise.all([catalog(`/${restaurantId}`),catalog(`/${restaurantId}/foods`)]);
 if (!restaurant.ownerId || restaurant.isOpen === false) throw fail(409,'This restaurant is not accepting orders');
 const owner = await pool.query("SELECT id FROM users WHERE id=$1 AND role='restaurant' AND approved=true",[restaurant.ownerId]);
 if (!owner.rowCount) throw fail(409,'Restaurant is awaiting approval');
 const priced = priceOrder(items,foods,coupon);
 const order = await transaction(async client => {
  const {rows} = await client.query(`INSERT INTO orders(user_id,restaurant_id,restaurant_owner_id,restaurant_name,restaurant_address,items,total_amount,delivery_address,idempotency_key,breakdown) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) ON CONFLICT(user_id,idempotency_key) DO NOTHING RETURNING *`,[req.user.id,restaurantId,restaurant.ownerId,restaurant.name,restaurant.address,JSON.stringify(priced.items),priced.total,deliveryAddress.trim(),key,JSON.stringify(priced.breakdown)]);
  if (!rows[0]) return (await client.query('SELECT * FROM orders WHERE user_id=$1 AND idempotency_key=$2',[req.user.id,key])).rows[0];
  await event(client,rows[0],req.user.id); return rows[0];
 });
 res.status(201).json({order});
};
exports.getOrders = async (req,res) => {
 const {role,id} = req.user;
 const clause = {customer:'user_id=$1',restaurant:'restaurant_owner_id=$1',rider:'rider_id=$1',admin:'true'}[role];
 const {rows} = await pool.query(`SELECT * FROM orders WHERE ${clause} ORDER BY created_at DESC LIMIT 100`,role === 'admin' ? [] : [id]);
 res.json({orders:rows});
};
exports.available = async (req,res) => {
 const {rows} = await pool.query("SELECT id,restaurant_name,restaurant_address,status,created_at FROM orders WHERE status='READY' AND rider_id IS NULL ORDER BY created_at LIMIT 100");
 res.json({orders:rows});
};
exports.getOrderById = async (req,res) => {
 const {rows} = await pool.query('SELECT * FROM orders WHERE id=$1',[req.params.id]);
 if (!rows[0] || !canRead(req.user,rows[0])) throw fail(404,'Order not found');
 const history = await pool.query('SELECT status,created_at FROM order_events WHERE order_id=$1 ORDER BY id',[req.params.id]);
 res.json({order:rows[0],history:history.rows});
};
exports.transition = async (req,res) => {
 const status = req.body.status;
 const order = await transaction(async client => {
  const {rows} = await client.query('SELECT * FROM orders WHERE id=$1 FOR UPDATE',[req.params.id]);
  if (!rows[0]) throw fail(404,'Order not found');
  authorizeTransition(req.user,rows[0],status);
  const updated = (await client.query('UPDATE orders SET status=$1,updated_at=NOW() WHERE id=$2 RETURNING *',[status,req.params.id])).rows[0];
  await event(client,updated,req.user.id); return updated;
 });
 res.json({order});
};
exports.claim = async (req,res) => {
 const order = await transaction(async client => {
  await client.query('SELECT id FROM users WHERE id=$1 FOR UPDATE',[req.user.id]);
  if ((await client.query("SELECT id FROM orders WHERE rider_id=$1 AND status IN ('READY','PICKED_UP')",[req.user.id])).rowCount) throw fail(409,'Complete your current delivery first');
  const {rows} = await client.query("UPDATE orders SET rider_id=$1,updated_at=NOW() WHERE id=$2 AND status='READY' AND rider_id IS NULL RETURNING *",[req.user.id,req.params.id]);
  if (!rows[0]) throw fail(409,'This delivery has already been claimed or is not ready');
  await event(client,rows[0],req.user.id); return rows[0];
 });
 res.json({order});
};