const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { fail } = require('@zaika/platform');
function credentials(body) {
 const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
 if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150 || typeof body.password !== 'string' || body.password.length < 10 || Buffer.byteLength(body.password) > 72) throw fail(400, 'Enter a valid email and a password of 10–72 bytes');
 return { email, password: body.password };
}
exports.register = async (req, res) => {
 const { email, password } = credentials(req.body);
 const { role = 'customer' } = req.body;
 const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
 if (!name || name.length > 100 || !['customer', 'restaurant', 'rider'].includes(role)) throw fail(400, 'Enter your name and choose a valid account type');
 try {
  const { rows } = await pool.query('INSERT INTO users(name,email,password,role,approved) VALUES($1,$2,$3,$4,$5) RETURNING id,name,email,role,approved', [name,email,await bcrypt.hash(password,12),role,role === 'customer']);
  res.status(201).json({ user: rows[0] });
 } catch (err) { if (err.code === '23505') throw fail(409, 'Email already registered'); throw err; }
};
exports.login = async (req, res) => {
 const { email, password } = credentials(req.body);
 const { rows } = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
 const user = rows[0];
 if (!user || !(await bcrypt.compare(password, user.password))) throw fail(401, 'Invalid email or password');
 const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { algorithm:'HS256',expiresIn:'2h',issuer:'zaika',audience:'zaika-api' });
 delete user.password; res.json({ token,user });
};