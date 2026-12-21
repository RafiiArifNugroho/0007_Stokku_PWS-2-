const { Op, col } = require('sequelize');
const db = require('../models');
const { sendResponse } = require('../utils/response');
const {
  ALL_UNITS,
  validateUnitQuantity,
  parsePagination,
  computeStockStatus
} = require('../utils/validator');

const { Item, Category, Supplier, StockIn, StockOut, User } = db;

const formatItem = (item) => {
  const json = item.toJSON();
  return {
    ...json,
    category_name: json.category ? json.category.name : null,
    supplier_name: json.supplier ? json.supplier.name : null,
    stock_status: computeStockStatus(json.stock, json.min_stock)
  };
};

const getAll = async (req, res, next) => {
  try {
    const search = (req.query.search || '').trim();
    const { category_id, supplier_id, status } = req.query;
    const { page, limit, offset } = parsePagination(req.query);

    const where = {};

    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { sku: { [Op.iLike]: `%${search}%` } }
      ];
    }

    if (category_id) {
      const catId = Number.parseInt(category_id, 10);
      if (!Number.isInteger(catId) || catId <= 0) {
        return sendResponse(res, 400, false, 'Parameter category_id tidak valid');
      }
      where.category_id = catId;
    }

    if (supplier_id) {
      const supId = Number.parseInt(supplier_id, 10);
      if (!Number.isInteger(supId) || supId <= 0) {
        return sendResponse(res, 400, false, 'Parameter supplier_id tidak valid');
      }
      where.supplier_id = supId;
    }

    if (status) {
      if (status === 'habis') {
        where.stock = 0;
      } else if (status === 'menipis') {
        where.stock = { [Op.gt]: 0, [Op.lte]: col('min_stock') };
      } else if (status === 'aman') {
        where.stock = { [Op.gt]: col('min_stock') };
      } else {
        return sendResponse(res, 400, false, 'Parameter status harus salah satu dari: habis, menipis, aman');
      }
    }

    const { rows, count } = await Item.findAndCountAll({
      where,
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: Supplier, as: 'supplier', attributes: ['id', 'name'] }
      ],
      order: [['id', 'DESC']],
      limit,
      offset
    });

    return sendResponse(res, 200, true, 'Daftar barang berhasil dimuat', rows.map(formatItem), {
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
      return sendResponse(res, 400, false, 'ID barang tidak valid');
    }

    const item = await Item.findByPk(id, {
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: Supplier, as: 'supplier', attributes: ['id', 'name', 'phone'] }
      ]
    });

    if (!item) {
      return sendResponse(res, 404, false, 'Barang tidak ditemukan');
    }

    const [stockIns, stockOuts] = await Promise.all([
      StockIn.findAll({
        where: { item_id: id },
        include: [{ model: User, as: 'user', attributes: ['id', 'name'] }],
        order: [['date', 'DESC'], ['id', 'DESC']]
      }),
      StockOut.findAll({
        where: { item_id: id },
        include: [{ model: User, as: 'user', attributes: ['id', 'name'] }],
        order: [['date', 'DESC'], ['id', 'DESC']]
      })
    ]);

    return sendResponse(res, 200, true, 'Detail barang berhasil dimuat', {
      ...formatItem(item),
      stock_ins: stockIns.map((entry) => ({
        ...entry.toJSON(),
        user_name: entry.user ? entry.user.name : null
      })),
      stock_outs: stockOuts.map((entry) => ({
        ...entry.toJSON(),
        user_name: entry.user ? entry.user.name : null
      }))
    });
  } catch (err) {
    return next(err);
  }
};

const create = async (req, res, next) => {
  try {
    const { category_id, supplier_id, sku, name, unit, price, min_stock } = req.body || {};

    if (!category_id || !supplier_id || !sku || !name || !unit || price === undefined || min_stock === undefined) {
      return sendResponse(res, 400, false, 'Semua field wajib diisi');
    }

    if (!ALL_UNITS.includes(unit)) {
      return sendResponse(res, 400, false, `Satuan tidak valid. Pilihan: ${ALL_UNITS.join(', ')}`);
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return sendResponse(res, 400, false, 'Harga harus lebih dari 0');
    }

    if (!validateUnitQuantity(unit, min_stock)) {
      return sendResponse(res, 400, false, 'Format stok minimum tidak valid untuk satuan tersebut');
    }

    const [category, supplier, existingSku] = await Promise.all([
      Category.findByPk(category_id),
      Supplier.findByPk(supplier_id),
      Item.findOne({ where: { sku: String(sku).trim() } })
    ]);

    if (!category) {
      return sendResponse(res, 404, false, 'Kategori tidak ditemukan');
    }
    if (!supplier) {
      return sendResponse(res, 404, false, 'Supplier tidak ditemukan');
    }
    if (existingSku) {
      return sendResponse(res, 409, false, 'SKU barang sudah ada');
    }

    const item = await Item.create({
      category_id: Number(category_id),
      supplier_id: Number(supplier_id),
      sku: String(sku).trim(),
      name: String(name).trim(),
      unit,
      price: numericPrice,
      stock: 0,
      min_stock: Number(min_stock)
    });

    const createdItem = await Item.findByPk(item.id, {
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: Supplier, as: 'supplier', attributes: ['id', 'name'] }
      ]
    });

    return sendResponse(res, 201, true, 'Barang berhasil ditambahkan', formatItem(createdItem));
  } catch (err) {
    return next(err);
  }
};

const update = async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return sendResponse(res, 400, false, 'ID barang tidak valid');
    }

    const { category_id, supplier_id, sku, name, unit, price, min_stock } = req.body || {};

    if (!category_id || !supplier_id || !sku || !name || !unit || price === undefined || min_stock === undefined) {
      return sendResponse(res, 400, false, 'Semua field wajib diisi');
    }

    if (!ALL_UNITS.includes(unit)) {
      return sendResponse(res, 400, false, `Satuan tidak valid. Pilihan: ${ALL_UNITS.join(', ')}`);
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return sendResponse(res, 400, false, 'Harga harus lebih dari 0');
    }

    if (!validateUnitQuantity(unit, min_stock)) {
      return sendResponse(res, 400, false, 'Format stok minimum tidak valid untuk satuan tersebut');
    }

    const item = await Item.findByPk(id);
    if (!item) {
      return sendResponse(res, 404, false, 'Barang tidak ditemukan');
    }

    if (item.unit !== unit) {
      const [inCount, outCount] = await Promise.all([
        StockIn.count({ where: { item_id: id } }),
        StockOut.count({ where: { item_id: id } })
      ]);
      if (inCount > 0 || outCount > 0) {
        return sendResponse(res, 400, false, 'Satuan tidak boleh diubah jika barang sudah punya riwayat transaksi');
      }
    }

    const [category, supplier, duplicateSku] = await Promise.all([
      Category.findByPk(category_id),
      Supplier.findByPk(supplier_id),
      Item.findOne({ where: { sku: String(sku).trim(), id: { [Op.ne]: id } } })
    ]);

    if (!category) {
      return sendResponse(res, 404, false, 'Kategori tidak ditemukan');
    }
    if (!supplier) {
      return sendResponse(res, 404, false, 'Supplier tidak ditemukan');
    }
    if (duplicateSku) {
      return sendResponse(res, 409, false, 'SKU barang sudah ada');
    }

    await item.update({
      category_id: Number(category_id),
      supplier_id: Number(supplier_id),
      sku: String(sku).trim(),
      name: String(name).trim(),
      unit,
      price: numericPrice,
      min_stock: Number(min_stock)
    });

    const updatedItem = await Item.findByPk(id, {
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: Supplier, as: 'supplier', attributes: ['id', 'name'] }
      ]
    });

    return sendResponse(res, 200, true, 'Barang berhasil diubah', formatItem(updatedItem));
  } catch (err) {
    return next(err);
  }
};

const remove = async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      return sendResponse(res, 400, false, 'ID barang tidak valid');
    }

    const item = await Item.findByPk(id);
    if (!item) {
      return sendResponse(res, 404, false, 'Barang tidak ditemukan');
    }

    const [inCount, outCount] = await Promise.all([
      StockIn.count({ where: { item_id: id } }),
      StockOut.count({ where: { item_id: id } })
    ]);

    if (inCount > 0 || outCount > 0) {
      return sendResponse(res, 400, false, 'Barang masih memiliki riwayat transaksi');
    }

    await item.destroy();
    return sendResponse(res, 200, true, 'Barang berhasil dihapus');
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
