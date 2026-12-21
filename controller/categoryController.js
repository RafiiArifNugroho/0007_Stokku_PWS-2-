const { Op } = require('sequelize');
const db = require('../models');
const { sendResponse } = require('../utils/response');
const { parsePagination } = require('../utils/validator');

const { Category, Item } = db;

const getAll = async (req, res, next) => {
  try {
    const search = (req.query.search || '').trim();
    const { page, limit, offset } = parsePagination(req.query);

    const where = {};
    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } }
      ];
    }

    const { rows, count } = await Category.findAndCountAll({
      where,
      order: [['id', 'DESC']],
      limit,
      offset
    });

    return sendResponse(res, 200, true, 'Daftar kategori berhasil dimuat', rows, {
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
      return sendResponse(res, 400, false, 'ID kategori tidak valid');
    }

    const category = await Category.findByPk(id, {
      include: [
        {
          model: Item,
          as: 'items',
          attributes: ['id', 'sku', 'name', 'unit', 'price', 'stock', 'min_stock']
        }
      ]
    });

    if (!category) {
      return sendResponse(res, 404, false, 'Kategori tidak ditemukan');
    }

    return sendResponse(res, 200, true, 'Detail kategori berhasil dimuat', category);
  } catch (err) {
    return next(err);
  }
};

const create = async (req, res, next) => {
  try {
    const { name, description } = req.body || {};
    if (!name || !String(name).trim()) {
      return sendResponse(res, 400, false, 'Nama kategori wajib diisi');
    }

    const trimmedName = String(name).trim();
    const existing = await Category.findOne({ where: { name: trimmedName } });
    if (existing) {
      return sendResponse(res, 409, false, 'Nama kategori sudah ada');
    }

    const category = await Category.create({
      name: trimmedName,
      description: description ? String(description).trim() : null
    });

    return sendResponse(res, 201, true, 'Kategori berhasil ditambahkan', category);
  } catch (err) {
    return next(err);
  }
};

const update = async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return sendResponse(res, 400, false, 'ID kategori tidak valid');
    }

    const { name, description } = req.body || {};
    if (!name || !String(name).trim()) {
      return sendResponse(res, 400, false, 'Nama kategori wajib diisi');
    }

    const category = await Category.findByPk(id);
    if (!category) {
      return sendResponse(res, 404, false, 'Kategori tidak ditemukan');
    }

    const trimmedName = String(name).trim();
    const duplicate = await Category.findOne({
      where: {
        name: trimmedName,
        id: { [Op.ne]: id }
      }
    });
    if (duplicate) {
      return sendResponse(res, 409, false, 'Nama kategori sudah ada');
    }

    await category.update({
      name: trimmedName,
      description: description !== undefined ? (description ? String(description).trim() : null) : category.description
    });

    return sendResponse(res, 200, true, 'Kategori berhasil diubah', category);
  } catch (err) {
    return next(err);
  }
};

const remove = async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return sendResponse(res, 400, false, 'ID kategori tidak valid');
    }

    const category = await Category.findByPk(id);
    if (!category) {
      return sendResponse(res, 404, false, 'Kategori tidak ditemukan');
    }

    const usedCount = await Item.count({ where: { category_id: id } });
    if (usedCount > 0) {
      return sendResponse(res, 400, false, 'Kategori masih digunakan oleh barang');
    }

    await category.destroy();
    return sendResponse(res, 200, true, 'Kategori berhasil dihapus');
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
