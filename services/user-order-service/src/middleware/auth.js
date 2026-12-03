const { tokenUser, fail } = require('@zaika/platform');
const { pool } = require('../config/db');
module.exports = async (req, res, next) => {
 const token = tokenUser(req);
 const { rows } = await pool.query('SELECT id,name,email,role,approved FROM users WHERE id=$1', [token.id]);
 if (!rows[0]) throw fail(401, 'Account no longer exists');
 req.user = rows[0]; next();
};