const db = require('../models');

// Inisialisasi koneksi PostgreSQL dan sinkronisasi skema model Sequelize.
// Set DB_SYNC_ALTER=false di production jika skema tabel sudah stabil.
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
