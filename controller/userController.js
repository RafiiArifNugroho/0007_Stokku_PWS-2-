const bcrypt = require('bcrypt');
const { Op } = require('sequelize');
const db = require('../models');
const { sendResponse } = require('../utils/response');
const { USER_ROLES, isValidEmail, parsePagination } = require('../utils/validator');

const { User, StockIn, StockOut } = db;
const USER_PUBLIC_ATTRIBUTES = ['id', 'name', 'email', 'role', 'is_active', 'created_at', 'updated_at'];

const getAll = async (req, res, next) => {
  try {
    const search = (req.query.search || '').trim();
    const role = (req.query.role || '').trim();
    const isActiveParam = req.query.is_active;
    const { page, limit, offset } = parsePagination(req.query);

    const where = {};

    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } }
      ];
    }

    if (role) {
      if (!USER_ROLES.includes(role)) {
        return sendResponse(res, 400, false, `Parameter role harus salah satu dari: ${USER_ROLES.join(', ')}`);
      }
      where.role = role;
    }

    if (isActiveParam !== undefined && isActiveParam !== '') {
      if (isActiveParam === 'true' || isActiveParam === true) {
        where.is_active = true;
      } else if (isActiveParam === 'false' || isActiveParam === false) {
        where.is_active = false;
      } else {
        return sendResponse(res, 400, false, 'Parameter is_active harus true atau false');
      }
    }

    const { rows, count } = await User.findAndCountAll({
      where,
      attributes: USER_PUBLIC_ATTRIBUTES,
      order: [['id', 'DESC']],
      limit,
      offset
    });

    return sendResponse(res, 200, true, 'Daftar pengguna berhasil dimuat', rows, {
      page,
      limit,
      total: count
    });
  } catch (err) {
    return next(err);
  }
};

const getById = async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return sendResponse(res, 400, false, 'ID pengguna tidak valid');
    }

    const user = await User.findByPk(id, { attributes: USER_PUBLIC_ATTRIBUTES });
    if (!user) {
      return sendResponse(res, 404, false, 'Pengguna tidak ditemukan');
    }

    return sendResponse(res, 200, true, 'Detail pengguna berhasil dimuat', user);
  } catch (err) {
    return next(err);
  }
};

const create = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body || {};

    if (!name || !email || !password || !role) {
      return sendResponse(res, 400, false, 'Semua field wajib diisi');
    }

    if (!isValidEmail(email)) {
      return sendResponse(res, 400, false, 'Format email tidak valid');
    }

    if (String(password).length < 6) {
      return sendResponse(res, 400, false, 'Password minimal 6 karakter');
    }

    if (!USER_ROLES.includes(role)) {
      return sendResponse(res, 400, false, `Role tidak valid. Pilihan: ${USER_ROLES.join(', ')}`);
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ where: { email: normalizedEmail } });
    if (existing) {
      return sendResponse(res, 409, false, 'Email sudah digunakan');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password_hash: passwordHash,
      role,
      is_active: true
    });

    return sendResponse(res, 201, true, 'Pengguna berhasil ditambahkan', {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      is_active: user.is_active
    });
  } catch (err) {
    return next(err);
  }
};

const update = async (req, res, next) => {
  try {
    const targetId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return sendResponse(res, 400, false, 'ID pengguna tidak valid');
    }

    const { name, role, is_active } = req.body || {};

    if (targetId === req.user.id && ((role && role !== 'admin') || is_active === false)) {
      return sendResponse(res, 400, false, 'Admin tidak boleh menurunkan peran atau menonaktifkan akunnya sendiri');
    }

    const updates = {};
    if (name !== undefined) {
      if (!String(name).trim()) {
        return sendResponse(res, 400, false, 'Nama tidak boleh kosong');
      }
      updates.name = String(name).trim();
    }
    if (role !== undefined) {
      if (!USER_ROLES.includes(role)) {
        return sendResponse(res, 400, false, `Role tidak valid. Pilihan: ${USER_ROLES.join(', ')}`);
      }
      updates.role = role;
    }
    if (is_active !== undefined) {
      if (typeof is_active !== 'boolean') {
        return sendResponse(res, 400, false, 'Field is_active harus bertipe boolean');
      }
      updates.is_active = is_active;
    }

    if (Object.keys(updates).length === 0) {
      return sendResponse(res, 400, false, 'Tidak ada data yang diubah');
    }

    const user = await User.findByPk(targetId);
    if (!user) {
      return sendResponse(res, 404, false, 'Pengguna tidak ditemukan');
    }

    await user.update(updates);

    return sendResponse(res, 200, true, 'Pengguna berhasil diperbarui', {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      is_active: user.is_active
    });
  } catch (err) {
    return next(err);
  }
};

const remove = async (req, res, next) => {
  try {
    const targetId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      return sendResponse(res, 400, false, 'ID pengguna tidak valid');
    }

    if (targetId === req.user.id) {
      return sendResponse(res, 400, false, 'Admin tidak boleh menghapus akunnya sendiri');
    }

    const user = await User.findByPk(targetId);
    if (!user) {
      return sendResponse(res, 404, false, 'Pengguna tidak ditemukan');
    }

    const [inCount, outCount] = await Promise.all([
      StockIn.count({ where: { user_id: targetId } }),
      StockOut.count({ where: { user_id: targetId } })
    ]);

    if (inCount > 0 || outCount > 0) {
      return sendResponse(res, 400, false, 'Pengguna masih memiliki riwayat transaksi');
    }

    await user.destroy();
    return sendResponse(res, 200, true, 'Pengguna berhasil dihapus');
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getAll,
  getById,
  create,
  update,
  remove
};
