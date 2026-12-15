const db = require('../models');

async function connectDatabase() {
  try {
    await db.sequelize.authenticate();
    console.log('Database PostgreSQL connected successfully');

    const shouldAlter = process.env.DB_SYNC_ALTER !== 'false';
    await db.sequelize.sync(shouldAlter ? { alter: true } : {});
    console.log('Database models synchronized');
  } catch (err) {
    console.error('Database connection failed:', err.message);
    throw err;
  }
}

module.exports = connectDatabase;
