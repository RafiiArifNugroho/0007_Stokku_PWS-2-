const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDatabase = require('./config/db');
const swaggerRouter = require('./docs/swagger');
const apiRouter = require('./routes/api');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const { sendResponse } = require('./utils/response');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Info endpoint & dokumentasi Swagger dapat diakses tanpa login dan tanpa koneksi database.
app.get('/', (req, res) => {
  return sendResponse(res, 200, true, 'UMKM StokKu REST API aktif', {
    name: 'UMKM StokKu Backend API',
    version: '2.0.0',
    docs: '/api-docs',
    openapi: '/openapi.json',
    base_api: '/api'
  });
});

app.use(swaggerRouter);

let databaseReady = false;
let databasePromise = null;

app.use('/api', async (req, res, next) => {
  try {
    if (!databaseReady) {
      if (!databasePromise) {
        databasePromise = connectDatabase();
      }
      await databasePromise;
      databaseReady = true;
    }
    return next();
  } catch (error) {
    console.error('Database initialization failed:', error.message);
    databasePromise = null;
    return sendResponse(res, 500, false, 'Database initialization failed.');
  }
});

app.use('/api', apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

// Jalankan server ketika index.js dieksekusi langsung di komputer lokal.
// Vercel tetap dapat mengimpor app tanpa membuka port tambahan.
if (require.main === module && !process.env.VERCEL) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`UMKM StokKu Backend running at http://localhost:${port}`);
    console.log(`Swagger UI: http://localhost:${port}/api-docs`);
    console.log(`OpenAPI JSON: http://localhost:${port}/openapi.json`);
  });
}

module.exports = app;
