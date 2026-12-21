const { Op } = require('sequelize');
const db = require('../models');
const { sendResponse } = require('../utils/response');
const { parsePagination, isValidEmail } = require('../utils/validator');

const { Supplier, Item } = db;

const getAll = async (req, res, next) => {
  try {
    const search = (req.query.search || '').trim();
    const { page, limit, offset } = parsePagination(req.query);

    const where = {};
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { phone: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } }
      ];
    }

    const { rows, count } = await Supplier.findAndCountAll({
      where,
      order: [['id', 'DESC']],
      limit,
      offset
    });

    return sendResponse(res, 200, true, 'Daftar supplier berhasil dimuat', rows, {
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
      return sendResponse(res, 400, false, 'ID supplier tidak valid');
    }

    const supplier = await Supplier.findByPk(id, {
      include: [
        {
          model: Item,
          as: 'items',
          attributes: ['id', 'category_id', 'sku', 'name', 'unit', 'price', 'stock', 'min_stock']
        }
      ]
    });

    if (!supplier) {
      return sendResponse(res, 404, false, 'Supplier tidak ditemukan');
    }

    return sendResponse(res, 200, true, 'Detail supplier berhasil dimuat', supplier);
  } catch (err) {
    return next(err);
  }
};

const create = async (req, res, next) => {
  try {
    const { name, phone, email, address } = req.body || {};
    if (!name || !String(name).trim() || !phone || !String(phone).trim()) {
      return sendResponse(res, 400, false, 'Nama dan nomor telepon supplier wajib diisi');
    }

    if (email && !isValidEmail(email)) {
      return sendResponse(res, 400, false, 'Format email supplier tidak valid');
    }

    const supplier = await Supplier.create({
      name: String(name).trim(),
      phone: String(phone).trim(),
      email: email ? String(email).trim().toLowerCase() : null,
      address: address ? String(address).trim() : null
    });

    return sendResponse(res, 201, true, 'Supplier berhasil ditambahkan', supplier);
  } catch (err) {
    return next(err);
  }
};

const update = async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return sendResponse(res, 400, false, 'ID supplier tidak valid');
    }

    const { name, phone, email, address } = req.body || {};
    if (!name || !String(name).trim() || !phone || !String(phone).trim()) {
      return sendResponse(res, 400, false, 'Nama dan nomor telepon supplier wajib diisi');
    }

    if (email && !isValidEmail(email)) {
      return sendResponse(res, 400, false, 'Format email supplier tidak valid');
    }

    const supplier = await Supplier.findByPk(id);
    if (!supplier) {
      return sendResponse(res, 404, false, 'Supplier tidak ditemukan');
    }

    await supplier.update({
      name: String(name).trim(),
      phone: String(phone).trim(),
      email: email !== undefined ? (email ? String(email).trim().toLowerCase() : null) : supplier.email,
      address: address !== undefined ? (address ? String(address).trim() : null) : supplier.address
    });

    return sendResponse(res, 200, true, 'Supplier berhasil diubah', supplier);
  } catch (err) {
    return next(err);
  }
};

const remove = async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return sendResponse(res, 400, false, 'ID supplier tidak valid');
    }

    const supplier = await Supplier.findByPk(id);
    if (!supplier) {
      return sendResponse(res, 404, false, 'Supplier tidak ditemukan');
    }

    const usedCount = await Item.count({ where: { supplier_id: id } });
    if (usedCount > 0) {
      return sendResponse(res, 400, false, 'Supplier masih digunakan oleh barang');
    }

    await supplier.destroy();
    return sendResponse(res, 200, true, 'Supplier berhasil dihapus');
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
