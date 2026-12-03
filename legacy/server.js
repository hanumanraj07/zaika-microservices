require('dotenv').config({ quiet: true });

const app = require('./app');
const pool = require('./config/db');
const { createUsersTable } = require('./models/userModel');

const PORT = process.env.PORT || 3000;

const start = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET must be set in the environment');
    }

    await pool.query('SELECT 1');
    console.log(`Connected to PostgreSQL database "${process.env.DB_NAME || 'zaika'}"`);

    await createUsersTable();
    console.log('Users table ready');

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

start();
