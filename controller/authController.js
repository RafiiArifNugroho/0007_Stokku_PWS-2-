const bcrypt = require('bcrypt');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const db = require('../models');
const { sendResponse } = require('../utils/response');
const { isValidEmail } = require('../utils/validator');

const { User, RefreshToken } = db;

const getJwtSecret = () => process.env.JWT_SECRET;
const getJwtExpires = () => process.env.JWT_EXPIRES || '15m';
const getRefreshExpiryMs = () => {
  const days = Number(process.env.JWT_REFRESH_EXPIRES_DAYS) || 7;
  return days * 24 * 60 * 60 * 1000;
};

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
      return sendResponse(res, 400, false, 'Nama, email, dan password wajib diisi');
    }

    if (!isValidEmail(email)) {
      return sendResponse(res, 400, false, 'Format email tidak valid');
    }

    if (String(password).length < 6) {
      return sendResponse(res, 400, false, 'Password minimal 6 karakter');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ where: { email: normalizedEmail } });
    if (existing) {
      return sendResponse(res, 409, false, 'Email sudah digunakan');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password_hash: passwordHash,
      role: 'staf',
      is_active: true
    });

    return sendResponse(res, 201, true, 'Registrasi berhasil', {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    });
  } catch (err) {
    return next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return sendResponse(res, 400, false, 'Email dan password wajib diisi');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ where: { email: normalizedEmail } });
    if (!user) {
      return sendResponse(res, 401, false, 'Email atau password salah');
    }

    if (!user.is_active) {
      return sendResponse(res, 401, false, 'Akun nonaktif');
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return sendResponse(res, 401, false, 'Email atau password salah');
    }

    const secret = getJwtSecret();
    if (!secret) {
      return sendResponse(res, 500, false, 'Konfigurasi JWT_SECRET belum diatur');
    }

    const accessToken = jwt.sign(
      { id: user.id, role: user.role },
      secret,
      { expiresIn: getJwtExpires() }
    );

    // Simpan refresh token dalam bentuk hash SHA-256 agar token mentah tidak tersimpan di database.
    const refreshTokenPlain = crypto.randomBytes(64).toString('hex');
    const refreshTokenHash = crypto.createHash('sha256').update(refreshTokenPlain).digest('hex');
    const expiresAt = new Date(Date.now() + getRefreshExpiryMs());

    await RefreshToken.create({
      user_id: user.id,
      token_hash: refreshTokenHash,
      expires_at: expiresAt
    });

    return sendResponse(res, 200, true, 'Login berhasil', {
      access_token: accessToken,
      refresh_token: refreshTokenPlain,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    return next(err);
  }
};

const refresh = async (req, res, next) => {
  try {
    const { refresh_token } = req.body || {};
    if (!refresh_token) {
      return sendResponse(res, 400, false, 'Refresh token wajib disertakan');
    }

    const tokenHash = crypto.createHash('sha256').update(refresh_token).digest('hex');
    const tokenRecord = await RefreshToken.findOne({
      where: {
        token_hash: tokenHash,
        revoked_at: null,
        expires_at: { [Op.gt]: new Date() }
      },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email', 'role', 'is_active']
        }
      ]
    });

    if (!tokenRecord) {
      return sendResponse(res, 401, false, 'Refresh token tidak valid atau sudah kedaluwarsa');
    }

    if (!tokenRecord.user || !tokenRecord.user.is_active) {
      return sendResponse(res, 401, false, 'Pengguna tidak aktif atau tidak ditemukan');
    }

    const secret = getJwtSecret();
    if (!secret) {
      return sendResponse(res, 500, false, 'Konfigurasi JWT_SECRET belum diatur');
    }

    const accessToken = jwt.sign(
      { id: tokenRecord.user.id, role: tokenRecord.user.role },
      secret,
      { expiresIn: getJwtExpires() }
    );

    return sendResponse(res, 200, true, 'Token berhasil diperbarui', {
      access_token: accessToken
    });
  } catch (err) {
    return next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    const { refresh_token } = req.body || {};

    if (refresh_token) {
      const tokenHash = crypto.createHash('sha256').update(refresh_token).digest('hex');
      await RefreshToken.update(
        { revoked_at: new Date() },
        { where: { token_hash: tokenHash, user_id: req.user.id, revoked_at: null } }
      );
    }

    return sendResponse(res, 200, true, 'Logout berhasil');
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  register,
  login,
  refresh,
  logout
};
