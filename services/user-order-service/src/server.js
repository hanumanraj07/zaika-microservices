require('dotenv').config({path:require('node:path').resolve(__dirname,'../.env')});
const express = require('express');
const {security,errors,validateSecret,roles,authLimiter,fail} = require('@zaika/platform');
const {pool,connectDB} = require('./config/db');
const auth = require('./middleware/auth');
const app = express();
security(app); app.use(express.json({limit:'100kb'}));
app.get('/health',async(req,res) => { await pool.query('SELECT 1'); res.json({service:'zaika-user-order',status:'OK'}); });
app.get('/api/auth/me',auth,(req,res) => res.json({user:req.user}));
app.use('/api/auth',require('./routes/authRoutes'));
app.get('/api/admin/users',auth,roles('admin'),async(req,res) => {
 const {rows} = await pool.query('SELECT id,name,email,role,approved,created_at FROM users ORDER BY created_at DESC LIMIT 200');
 res.json({users:rows});
});
app.patch('/api/admin/users/:id/approval',auth,roles('admin'),async(req,res) => {
 if (typeof req.body.approved !== 'boolean' || !/^\d+$/.test(req.params.id)) throw fail(400,'A user ID and approval value are required');
 const {rows} = await pool.query("UPDATE users SET approved=$1 WHERE id=$2 AND role IN ('restaurant','rider') RETURNING id,name,email,role,approved",[req.body.approved,req.params.id]);
 if (!rows[0]) throw fail(404,'Partner not found'); res.json({user:rows[0]});
});
app.use('/api/orders',require('./routes/orderRoutes')); errors(app);
async function start() {
 validateSecret(); await connectDB();
 const stopOutbox = require('./rabbitmq/outbox').start();
 const server = app.listen(process.env.PORT || 5001,() => console.log('Zaika user/order service ready'));
 const shutdown = () => { stopOutbox(); server.close(() => pool.end().then(() => process.exit(0))); setTimeout(() => process.exit(1),10000).unref(); };
 process.on('SIGTERM',shutdown); process.on('SIGINT',shutdown);
}
if (require.main === module) start().catch(err => { console.error(err.message); process.exit(1); });
module.exports = app;
