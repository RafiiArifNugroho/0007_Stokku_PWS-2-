const express = require('express');
const router = express.Router();

const authController = require('../controller/authController');
const dashboardController = require('../controller/dashboardController');
const categoryController = require('../controller/categoryController');
const supplierController = require('../controller/supplierController');
const itemController = require('../controller/itemController');
const stockInController = require('../controller/stockInController');
const stockOutController = require('../controller/stockOutController');
const userController = require('../controller/userController');
const reportController = require('../controller/reportController');
const profileController = require('../controller/profileController');

const { authenticateToken, requireAdmin } = require('../middleware/authMiddleware');

// ==================== AUTH ====================
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.post('/auth/refresh', authController.refresh);
router.post('/auth/logout', authenticateToken, authController.logout);

// ==================== DASHBOARD ====================
router.get('/dashboard', authenticateToken, dashboardController.getDashboard);

// ==================== CATEGORIES (CRUDS) ====================
router.get('/categories', authenticateToken, categoryController.getAll);
router.get('/categories/:id', authenticateToken, categoryController.getById);
router.post('/categories', authenticateToken, requireAdmin, categoryController.create);
router.put('/categories/:id', authenticateToken, requireAdmin, categoryController.update);
router.delete('/categories/:id', authenticateToken, requireAdmin, categoryController.remove);

// ==================== SUPPLIERS (CRUDS) ====================
router.get('/suppliers', authenticateToken, supplierController.getAll);
router.get('/suppliers/:id', authenticateToken, supplierController.getById);
router.post('/suppliers', authenticateToken, requireAdmin, supplierController.create);
router.put('/suppliers/:id', authenticateToken, requireAdmin, supplierController.update);
router.delete('/suppliers/:id', authenticateToken, requireAdmin, supplierController.remove);

// ==================== ITEMS (CRUDS) ====================
router.get('/items', authenticateToken, itemController.getAll);
router.get('/items/:id', authenticateToken, itemController.getById);
router.post('/items', authenticateToken, requireAdmin, itemController.create);
router.put('/items/:id', authenticateToken, requireAdmin, itemController.update);
router.delete('/items/:id', authenticateToken, requireAdmin, itemController.remove);

// ==================== STOCK-INS (CRUDS) ====================
router.get('/stock-ins', authenticateToken, stockInController.getAll);
router.get('/stock-ins/:id', authenticateToken, stockInController.getById);
router.post('/stock-ins', authenticateToken, stockInController.create);
router.put('/stock-ins/:id', authenticateToken, requireAdmin, stockInController.update);
router.delete('/stock-ins/:id', authenticateToken, requireAdmin, stockInController.remove);

// ==================== STOCK-OUTS (CRUDS) ====================
router.get('/stock-outs', authenticateToken, stockOutController.getAll);
router.get('/stock-outs/:id', authenticateToken, stockOutController.getById);
router.post('/stock-outs', authenticateToken, stockOutController.create);
router.put('/stock-outs/:id', authenticateToken, requireAdmin, stockOutController.update);
router.delete('/stock-outs/:id', authenticateToken, requireAdmin, stockOutController.remove);

// ==================== USERS (CRUDS - ADMIN ONLY) ====================
router.get('/users', authenticateToken, requireAdmin, userController.getAll);
router.get('/users/:id', authenticateToken, requireAdmin, userController.getById);
router.post('/users', authenticateToken, requireAdmin, userController.create);
router.put('/users/:id', authenticateToken, requireAdmin, userController.update);
router.delete('/users/:id', authenticateToken, requireAdmin, userController.remove);

// ==================== REPORTS ====================
router.get('/reports', authenticateToken, reportController.getByQuery);
router.get('/reports/:type', authenticateToken, reportController.getByType);

// ==================== PROFILE ====================
router.get('/profile', authenticateToken, profileController.getProfile);
router.put('/profile', authenticateToken, profileController.updateProfile);
router.put('/profile/password', authenticateToken, profileController.updatePassword);

module.exports = router;
