const { sendResponse } = require('../utils/response');

// Handler untuk endpoint yang tidak terdaftar (HTTP 404).
const notFoundHandler = (req, res) => {
  return sendResponse(res, 404, false, `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`);
};

// Middleware penanganan galat terpusat untuk JSON rusak dan error umum Sequelize.
const errorHandler = (err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendResponse(res, 400, false, 'Format JSON request body tidak valid');
  }

  if (err.name === 'SequelizeValidationError') {
    const message = err.errors && err.errors.length > 0 ? err.errors[0].message : 'Validasi data gagal';
    return sendResponse(res, 400, false, message);
  }

  if (err.name === 'SequelizeUniqueConstraintError') {
    const message = err.errors && err.errors.length > 0 ? err.errors[0].message : 'Data duplikat sudah terdaftar';
    return sendResponse(res, 409, false, message);
  }

  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return sendResponse(res, 400, false, 'Operasi gagal karena relasi data masih digunakan atau referensi tidak ditemukan');
  }

  console.error(err);
  return sendResponse(res, 500, false, 'Terjadi kesalahan pada server');
};

module.exports = {
  notFoundHandler,
  errorHandler
};
