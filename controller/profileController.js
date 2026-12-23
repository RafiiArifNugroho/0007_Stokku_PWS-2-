const bcrypt = require('bcrypt');
const db = require('../models');
const { sendResponse } = require('../utils/response');

const { User } = db;

const getProfile = async (req, res) => {
  return sendResponse(res, 200, true, 'Profil berhasil dimuat', req.user);
};

const updateProfile = async (req, res, next) => {
  try {
    const { name } = req.body || {};
    if (!name || !String(name).trim()) {
      return sendResponse(res, 400, false, 'Nama wajib diisi');
    }

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return sendResponse(res, 404, false, 'Pengguna tidak ditemukan');
    }

    const trimmedName = String(name).trim();
    await user.update({ name: trimmedName });

    return sendResponse(res, 200, true, 'Profil berhasil diubah', {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    });
  } catch (err) {
    return next(err);
  }
};

const updatePassword = async (req, res, next) => {
  try {
    const { old_password, new_password } = req.body || {};
    if (!old_password || !new_password) {
      return sendResponse(res, 400, false, 'Password lama dan password baru wajib diisi');
    }

    if (String(new_password).length < 6) {
      return sendResponse(res, 400, false, 'Password baru minimal 6 karakter');
    }

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return sendResponse(res, 404, false, 'Pengguna tidak ditemukan');
    }

    const isMatch = await bcrypt.compare(old_password, user.password_hash);
    if (!isMatch) {
      return sendResponse(res, 400, false, 'Password lama salah');
    }

    const newHash = await bcrypt.hash(new_password, 10);
    await user.update({ password_hash: newHash });

    return sendResponse(res, 200, true, 'Password berhasil diubah');
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  updatePassword
};
