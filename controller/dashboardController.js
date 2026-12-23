const { Op, col } = require('sequelize');
const db = require('../models');
const { sendResponse } = require('../utils/response');
const { computeStockStatus } = require('../utils/validator');

const { Item, Category, Supplier, StockIn, StockOut, User } = db;

const getDashboard = async (req, res, next) => {
  try {
    const [
      totalItems,
      totalCategories,
      totalSuppliers,
      stockOutOfStock,
      stockLow,
      stockSafe,
      lowOrOutItems,
      recentStockIns,
      recentStockOuts
    ] = await Promise.all([
      Item.count(),
      Category.count(),
      Supplier.count(),
      Item.count({ where: { stock: 0 } }),
      Item.count({
        where: {
          stock: {
            [Op.gt]: 0,
            [Op.lte]: col('min_stock')
          }
        }
      }),
      Item.count({
        where: {
          stock: {
            [Op.gt]: col('min_stock')
          }
        }
      }),
      Item.findAll({
        where: {
          stock: {
            [Op.lte]: col('min_stock')
          }
        },
        include: [
          {
            model: Category,
            as: 'category',
            attributes: ['id', 'name']
          }
        ],
        order: [['stock', 'ASC'], ['id', 'ASC']],
        limit: 10
      }),
      StockIn.findAll({
        include: [
          { model: Item, as: 'item', attributes: ['id', 'name', 'sku', 'unit'] },
          { model: User, as: 'user', attributes: ['id', 'name'] }
        ],
        order: [['date', 'DESC'], ['id', 'DESC']],
        limit: 5
      }),
      StockOut.findAll({
        include: [
          { model: Item, as: 'item', attributes: ['id', 'name', 'sku', 'unit'] },
          { model: User, as: 'user', attributes: ['id', 'name'] }
        ],
        order: [['date', 'DESC'], ['id', 'DESC']],
        limit: 5
      })
    ]);

    const formattedLowItems = lowOrOutItems.map((item) => {
      const json = item.toJSON();
      return {
        ...json,
        category_name: json.category ? json.category.name : null,
        stock_status: computeStockStatus(json.stock, json.min_stock)
      };
    });

    const formattedStockIns = recentStockIns.map((entry) => {
      const json = entry.toJSON();
      return {
        ...json,
        item_name: json.item ? json.item.name : null,
        sku: json.item ? json.item.sku : null,
        unit: json.item ? json.item.unit : null,
        user_name: json.user ? json.user.name : null
      };
    });

    const formattedStockOuts = recentStockOuts.map((entry) => {
      const json = entry.toJSON();
      return {
        ...json,
        item_name: json.item ? json.item.name : null,
        sku: json.item ? json.item.sku : null,
        unit: json.item ? json.item.unit : null,
        user_name: json.user ? json.user.name : null
      };
    });

    return sendResponse(res, 200, true, 'Data dashboard berhasil dimuat', {
      summary: {
        total_items: totalItems,
        total_categories: totalCategories,
        total_suppliers: totalSuppliers,
        stock_out_of_stock: stockOutOfStock,
        stock_low: stockLow,
        stock_safe: stockSafe
      },
      low_stock_items: formattedLowItems,
      recent_stock_ins: formattedStockIns,
      recent_stock_outs: formattedStockOuts
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = { getDashboard };
