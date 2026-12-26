const { Op } = require('sequelize');
const db = require('../models');
const { sendResponse } = require('../utils/response');
const {
  getTodayDateString,
  isValidDateString,
  validateUnitQuantity,
  parsePagination
} = require('../utils/validator');

const { sequelize, StockIn, Item, User } = db;

const formatStockIn = (entry) => {
  const json = entry.toJSON();
  return {
    ...json,
    item_name: json.item ? json.item.name : null,
    sku: json.item ? json.item.sku : null,
    unit: json.item ? json.item.unit : null,
    user_name: json.user ? json.user.name : null
  };
};

const getAll = async (req, res, next) => {
  try {
    const search = (req.query.search || '').trim();
    const itemIdParam = req.query.item_id;
    const from = (req.query.from || req.query.start_date || '').trim();
    const to = (req.query.to || req.query.end_date || '').trim();
    const { page, limit, offset } = parsePagination(req.query);

    const where = {};

    if (itemIdParam) {
      const itemId = Number.parseInt(itemIdParam, 10);
      if (!Number.isInteger(itemId) || itemId <= 0) {
        return sendResponse(res, 400, false, 'Parameter item_id tidak valid');
      }
      where.item_id = itemId;
    }

    if (from) {
      if (!isValidDateString(from)) {
        return sendResponse(res, 400, false, 'Format tanggal from harus YYYY-MM-DD');
      }
      where.date = { ...(where.date || {}), [Op.gte]: from };
    }

    if (to) {
      if (!isValidDateString(to)) {
        return sendResponse(res, 400, false, 'Format tanggal to harus YYYY-MM-DD');
      }
      where.date = { ...(where.date || {}), [Op.lte]: to };
    }

    if (search) {
      where[Op.or] = [
        { note: { [Op.iLike]: `%${search}%` } },
        { '$item.name$': { [Op.iLike]: `%${search}%` } },
        { '$item.sku$': { [Op.iLike]: `%${search}%` } }
      ];
    }

    const { rows, count } = await StockIn.findAndCountAll({
      where,
      include: [
        { model: Item, as: 'item', attributes: ['id', 'name', 'sku', 'unit'], required: true },
        { model: User, as: 'user', attributes: ['id', 'name'], required: true }
      ],
      order: [['date', 'DESC'], ['id', 'DESC']],
      limit,
      offset,
      subQuery: false
    });

    return sendResponse(res, 200, true, 'Daftar stok masuk berhasil dimuat', rows.map(formatStockIn), {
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
      return sendResponse(res, 400, false, 'ID transaksi stok masuk tidak valid');
    }

    const record = await StockIn.findByPk(id, {
      include: [
        { model: Item, as: 'item', attributes: ['id', 'name', 'sku', 'unit', 'stock'] },
        { model: User, as: 'user', attributes: ['id', 'name', 'email'] }
      ]
    });

    if (!record) {
      return sendResponse(res, 404, false, 'Transaksi stok masuk tidak ditemukan');
    }

    return sendResponse(res, 200, true, 'Detail transaksi stok masuk berhasil dimuat', formatStockIn(record));
  } catch (err) {
    return next(err);
  }
};

const create = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const { item_id, quantity, date, note } = req.body || {};

    if (!item_id || quantity === undefined || !date) {
      await transaction.rollback();
      return sendResponse(res, 400, false, 'Item ID, quantity, dan date wajib diisi');
    }

    if (!isValidDateString(date)) {
      await transaction.rollback();
      return sendResponse(res, 400, false, 'Format tanggal harus YYYY-MM-DD');
    }

    if (date > getTodayDateString()) {
      await transaction.rollback();
      return sendResponse(res, 400, false, 'Tanggal transaksi tidak boleh di masa depan');
    }

    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      await transaction.rollback();
      return sendResponse(res, 400, false, 'Quantity harus lebih dari 0');
    }

    // Kunci baris barang selama transaksi berlangsung untuk mencegah race condition saat pembaruan stok.
    const item = await Item.findByPk(item_id, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    if (!item) {
      await transaction.rollback();
      return sendResponse(res, 404, false, 'Barang tidak ditemukan');
    }

    if (!validateUnitQuantity(item.unit, qty)) {
      await transaction.rollback();
      return sendResponse(res, 400, false, 'Format quantity tidak valid untuk satuan barang tersebut');
    }

    const stockIn = await StockIn.create(
      {
        item_id: item.id,
        user_id: req.user.id,
        quantity: qty,
        date,
        note: note ? String(note).trim() : null
      },
      { transaction }
    );

    const newStock = Number((Number(item.stock) + qty).toFixed(2));
    await item.update({ stock: newStock }, { transaction });

    await transaction.commit();

    const createdRecord = await StockIn.findByPk(stockIn.id, {
      include: [
        { model: Item, as: 'item', attributes: ['id', 'name', 'sku', 'unit', 'stock'] },
        { model: User, as: 'user', attributes: ['id', 'name'] }
      ]
    });

    return sendResponse(res, 201, true, 'Transaksi stok masuk berhasil ditambahkan', formatStockIn(createdRecord));
  } catch (err) {
    if (!transaction.finished) {
      await transaction.rollback();
    }
    return next(err);
  }
};

const update = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      await transaction.rollback();
      return sendResponse(res, 400, false, 'ID transaksi stok masuk tidak valid');
    }

    const { quantity, date, note } = req.body || {};

    const record = await StockIn.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    if (!record) {
      await transaction.rollback();
      return sendResponse(res, 404, false, 'Transaksi stok masuk tidak ditemukan');
    }

    const item = await Item.findByPk(record.item_id, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    const newDate = date !== undefined ? date : record.date;
    if (!isValidDateString(newDate)) {
      await transaction.rollback();
      return sendResponse(res, 400, false, 'Format tanggal harus YYYY-MM-DD');
    }
    if (newDate > getTodayDateString()) {
      await transaction.rollback();
      return sendResponse(res, 400, false, 'Tanggal transaksi tidak boleh di masa depan');
    }

    const newQty = quantity !== undefined ? Number(quantity) : Number(record.quantity);
    if (!Number.isFinite(newQty) || newQty <= 0) {
      await transaction.rollback();
      return sendResponse(res, 400, false, 'Quantity harus lebih dari 0');
    }

    if (!validateUnitQuantity(item.unit, newQty)) {
      await transaction.rollback();
      return sendResponse(res, 400, false, 'Format quantity tidak valid untuk satuan barang tersebut');
    }

    const delta = Number((newQty - Number(record.quantity)).toFixed(2));
    const adjustedStock = Number((Number(item.stock) + delta).toFixed(2));

    if (adjustedStock < 0) {
      await transaction.rollback();
      return sendResponse(res, 400, false, 'Perubahan quantity menyebabkan stok barang menjadi negatif');
    }

    await record.update(
      {
        quantity: newQty,
        date: newDate,
        note: note !== undefined ? (note ? String(note).trim() : null) : record.note
      },
      { transaction }
    );

    if (delta !== 0) {
      await item.update({ stock: adjustedStock }, { transaction });
    }

    await transaction.commit();

    const updatedRecord = await StockIn.findByPk(id, {
      include: [
        { model: Item, as: 'item', attributes: ['id', 'name', 'sku', 'unit', 'stock'] },
        { model: User, as: 'user', attributes: ['id', 'name'] }
      ]
    });

    return sendResponse(res, 200, true, 'Transaksi stok masuk berhasil diperbarui', formatStockIn(updatedRecord));
  } catch (err) {
    if (!transaction.finished) {
      await transaction.rollback();
    }
    return next(err);
  }
};

const remove = async (req, res, next) => {
  const transaction = await sequelize.transaction();
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) {
      await transaction.rollback();
      return sendResponse(res, 400, false, 'ID transaksi stok masuk tidak valid');
    }

    const record = await StockIn.findByPk(id, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    if (!record) {
      await transaction.rollback();
      return sendResponse(res, 404, false, 'Transaksi stok masuk tidak ditemukan');
    }

    const item = await Item.findByPk(record.item_id, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    const adjustedStock = Number((Number(item.stock) - Number(record.quantity)).toFixed(2));
    if (adjustedStock < 0) {
      await transaction.rollback();
      return sendResponse(res, 400, false, 'Transaksi tidak dapat dihapus karena stok saat ini lebih kecil dari quantity masuk');
    }

    await item.update({ stock: adjustedStock }, { transaction });
    await record.destroy({ transaction });

    await transaction.commit();
    return sendResponse(res, 200, true, 'Transaksi stok masuk berhasil dihapus');
  } catch (err) {
    if (!transaction.finished) {
      await transaction.rollback();
    }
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
