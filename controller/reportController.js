const { Op } = require('sequelize');
const db = require('../models');
const { sendResponse } = require('../utils/response');
const { isValidDateString, computeStockStatus } = require('../utils/validator');

const { Item, Category, Supplier, StockIn, StockOut, User } = db;

const handleReportRequest = async (type, queryParams, res) => {
  const from = (queryParams.from || queryParams.start_date || '').trim();
  const to = (queryParams.to || queryParams.end_date || '').trim();

  if (from && !isValidDateString(from)) {
    return sendResponse(res, 400, false, 'Format tanggal from harus YYYY-MM-DD');
  }
  if (to && !isValidDateString(to)) {
    return sendResponse(res, 400, false, 'Format tanggal to harus YYYY-MM-DD');
  }

  let data = [];
  let summary = {};

  if (type === 'stock' || type === 'valuation') {
    const items = await Item.findAll({
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: Supplier, as: 'supplier', attributes: ['id', 'name'] }
      ],
      order: [['name', 'ASC']]
    });

    let totalValuation = 0;
    data = items.map((item) => {
      const json = item.toJSON();
      const stockValue = Number((Number(json.stock) * Number(json.price)).toFixed(2));
      totalValuation += stockValue;
      return {
        ...json,
        category_name: json.category ? json.category.name : null,
        supplier_name: json.supplier ? json.supplier.name : null,
        stock_status: computeStockStatus(json.stock, json.min_stock),
        stock_value: stockValue
      };
    });

    summary = {
      total_items: data.length,
      total_valuation: Number(totalValuation.toFixed(2))
    };
  } else if (type === 'stock-in') {
    const where = {};
    if (from) where.date = { ...(where.date || {}), [Op.gte]: from };
    if (to) where.date = { ...(where.date || {}), [Op.lte]: to };

    const entries = await StockIn.findAll({
      where,
      include: [
        { model: Item, as: 'item', attributes: ['id', 'name', 'sku', 'unit'] },
        { model: User, as: 'user', attributes: ['id', 'name'] }
      ],
      order: [['date', 'DESC'], ['id', 'DESC']]
    });

    let totalQuantity = 0;
    data = entries.map((entry) => {
      const json = entry.toJSON();
      totalQuantity += Number(json.quantity);
      return {
        ...json,
        name: json.item ? json.item.name : null,
        item_name: json.item ? json.item.name : null,
        sku: json.item ? json.item.sku : null,
        unit: json.item ? json.item.unit : null,
        user_name: json.user ? json.user.name : null
      };
    });

    summary = {
      total_transactions: data.length,
      total_quantity: Number(totalQuantity.toFixed(2))
    };
  } else if (type === 'stock-out') {
    const where = {};
    if (from) where.date = { ...(where.date || {}), [Op.gte]: from };
    if (to) where.date = { ...(where.date || {}), [Op.lte]: to };

    const entries = await StockOut.findAll({
      where,
      include: [
        { model: Item, as: 'item', attributes: ['id', 'name', 'sku', 'unit'] },
        { model: User, as: 'user', attributes: ['id', 'name'] }
      ],
      order: [['date', 'DESC'], ['id', 'DESC']]
    });

    let totalQuantity = 0;
    data = entries.map((entry) => {
      const json = entry.toJSON();
      totalQuantity += Number(json.quantity);
      return {
        ...json,
        name: json.item ? json.item.name : null,
        item_name: json.item ? json.item.name : null,
        sku: json.item ? json.item.sku : null,
        unit: json.item ? json.item.unit : null,
        user_name: json.user ? json.user.name : null
      };
    });

    summary = {
      total_transactions: data.length,
      total_quantity: Number(totalQuantity.toFixed(2))
    };
  } else {
    return sendResponse(res, 400, false, 'Jenis laporan tidak valid. Pilihan: stock, valuation, stock-in, stock-out');
  }

  return sendResponse(res, 200, true, `Laporan ${type} berhasil dimuat`, {
    report_type: type,
    start_date: from || null,
    end_date: to || null,
    summary,
    items: data
  });
};

const getByQuery = async (req, res, next) => {
  try {
    const type = req.query.type || 'stock';
    return await handleReportRequest(type, req.query, res);
  } catch (err) {
    return next(err);
  }
};

const getByType = async (req, res, next) => {
  try {
    const { type } = req.params;
    return await handleReportRequest(type, req.query, res);
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getByQuery,
  getByType
};
