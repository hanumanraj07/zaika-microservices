if (require('node:fs').existsSync('services/user-order-service/.env')) process.loadEnvFile('services/user-order-service/.env');
const { pool, connectDB } = require('../services/user-order-service/src/config/db');
const bcrypt = require('node:module').createRequire(require.resolve('../services/user-order-service/package.json'))('bcryptjs');
async function run() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME = 'Administrator' } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 14 || Buffer.byteLength(ADMIN_PASSWORD) > 72) throw new Error('Supply ADMIN_EMAIL and a 14–72 byte ADMIN_PASSWORD through the environment');
  await connectDB();
  await pool.query("INSERT INTO users(name,email,password,role,approved) VALUES($1,$2,$3,'admin',true)", [ADMIN_NAME, ADMIN_EMAIL.trim().toLowerCase(), await bcrypt.hash(ADMIN_PASSWORD, 12)]);
  console.log('Administrator created');
}
run().catch(err => { console.error(err.code === '23505' ? 'Account already exists; no role was changed' : err.message); process.exitCode = 1; }).finally(() => pool.end());
