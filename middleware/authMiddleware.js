const jwt = require('jsonwebtoken');
const db = require('../models');
const { sendResponse } = require('../utils/response');

// Middleware autentikasi: mengekstrak Bearer token, memverifikasi JWT,
// serta memastikan akun pengguna masih aktif di database.
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return sendResponse(res, 401, false, 'Access token tidak ditemukan');
  }

  const parts = authHeader.split(' ');
  const token = parts.length === 2 && /^Bearer$/i.test(parts[0]) ? parts[1] : null;

  if (!token) {
    return sendResponse(res, 401, false, 'Format token tidak valid');
  }

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return sendResponse(res, 500, false, 'Konfigurasi JWT_SECRET belum diatur');
    }

    const decoded = jwt.verify(token, secret);

    // Verifikasi status aktif & role langsung dari database pada setiap endpoint terproteksi (SRS v1.1)
    const user = await db.User.findByPk(decoded.id, {
      attributes: ['id', 'name', 'email', 'role', 'is_active', 'created_at', 'updated_at']
    });

    if (!user) {
      return sendResponse(res, 401, false, 'Pengguna tidak ditemukan');
    }

    if (!user.is_active) {
      return sendResponse(res, 401, false, 'Akun nonaktif');
    }

    req.user = user.toJSON();
    return next();
  } catch (err) {
    return sendResponse(res, 401, false, 'Access token tidak valid atau kedaluwarsa');
  }
};

const requireRole = (...roles) => {
  return (req, res, next) => {
    if (req.user && roles.includes(req.user.role)) {
      return next();
    }
    return sendResponse(res, 403, false, 'Anda tidak memiliki akses');
  };
};

const requireAdmin = requireRole('admin');

module.exports = {
  authenticateToken,
  requireRole,
  requireAdmin
};
