require('dotenv').config();
const bcrypt = require('bcrypt');
const db = require('../models');
const { getTodayDateString } = require('../utils/validator');

const { sequelize, User, Category, Supplier, Item, StockIn, StockOut, RefreshToken } = db;

async function seed() {
  try {
    await sequelize.authenticate();
    console.log('Connected to PostgreSQL database.');

    await sequelize.sync({ alter: true });
    console.log('Database tables synchronized.');

    await RefreshToken.destroy({ where: {}, truncate: true, cascade: true, restartIdentity: true });
    await StockOut.destroy({ where: {}, truncate: true, cascade: true, restartIdentity: true });
    await StockIn.destroy({ where: {}, truncate: true, cascade: true, restartIdentity: true });
    await Item.destroy({ where: {}, truncate: true, cascade: true, restartIdentity: true });
    await Supplier.destroy({ where: {}, truncate: true, cascade: true, restartIdentity: true });
    await Category.destroy({ where: {}, truncate: true, cascade: true, restartIdentity: true });
    await User.destroy({ where: {}, truncate: true, cascade: true, restartIdentity: true });
    console.log('Existing tables cleared.');

    const saltRounds = 10;
    const adminPasswordHash = await bcrypt.hash('admin123', saltRounds);
    const stafPasswordHash = await bcrypt.hash('staf123', saltRounds);

    const [adminUser] = await User.bulkCreate(
      [
        {
          name: 'Administrator StokKu',
          email: 'admin@stokku.com',
          password_hash: adminPasswordHash,
          role: 'admin',
          is_active: true
        },
        {
          name: 'Staf Toko',
          email: 'staf@stokku.com',
          password_hash: stafPasswordHash,
          role: 'staf',
          is_active: true
        }
      ],
      { returning: true }
    );
    console.log('Seeded users (admin@stokku.com / admin123, staf@stokku.com / staf123).');

    const categories = await Category.bulkCreate(
      [
        { name: 'Beras & Biji-bijian', description: 'Berbagai jenis beras dan biji-bijian pokok' },
        { name: 'Minyak & Lemak', description: 'Minyak goreng curah dan kemasan' },
        { name: 'Gula & Pemanis', description: 'Gula pasir dan pemanis lainnya' },
        { name: 'Tepung', description: 'Tepung terigu, tapioka, dan beras' },
        { name: 'Telur & Protein', description: 'Telur ayam dan produk protein harian' },
        { name: 'Rokok', description: 'Produk tembakau dan rokok' }
      ],
      { returning: true }
    );
    console.log('Seeded categories.');

    const suppliers = await Supplier.bulkCreate(
      [
        {
          name: 'UD Sumber Makmur',
          phone: '081234567890',
          email: 'sumbermakmur@gmail.com',
          address: 'Jl. Raya Sembako No. 10, Yogyakarta'
        },
        {
          name: 'Toko Grosir Berkah',
          phone: '089876543210',
          email: 'grosirberkah@yahoo.com',
          address: 'Pasar Beringharjo Kios 45, Yogyakarta'
        }
      ],
      { returning: true }
    );
    console.log('Seeded suppliers.');

    const items = await Item.bulkCreate(
      [
        {
          category_id: categories[0].id,
          supplier_id: suppliers[0].id,
          sku: 'BRS-ROJ-01',
          name: 'Beras Rojolele Premium',
          unit: 'kg',
          price: 14500.0,
          stock: 50.0,
          min_stock: 10.0
        },
        {
          category_id: categories[0].id,
          supplier_id: suppliers[1].id,
          sku: 'BRS-SET-02',
          name: 'Beras Setra Ramos',
          unit: 'kg',
          price: 13000.0,
          stock: 5.0,
          min_stock: 15.0
        },
        {
          category_id: categories[1].id,
          supplier_id: suppliers[0].id,
          sku: 'MNK-CRH-01',
          name: 'Minyak Goreng Curah',
          unit: 'liter',
          price: 15500.0,
          stock: 25.5,
          min_stock: 5.0
        },
        {
          category_id: categories[2].id,
          supplier_id: suppliers[0].id,
          sku: 'GLA-PSR-01',
          name: 'Gula Pasir Kristal',
          unit: 'sak',
          price: 16000.0,
          stock: 20.0,
          min_stock: 5.0
        },
        {
          category_id: categories[3].id,
          supplier_id: suppliers[1].id,
          sku: 'TPG-SGT-01',
          name: 'Tepung Terigu Segitiga Biru',
          unit: 'dus',
          price: 11000.0,
          stock: 10.0,
          min_stock: 3.0
        },
        {
          category_id: categories[4].id,
          supplier_id: suppliers[1].id,
          sku: 'TLR-AYM-01',
          name: 'Telur Ayam Ras',
          unit: 'butir',
          price: 2000.0,
          stock: 120.0,
          min_stock: 30.0
        },
        {
          category_id: categories[5].id,
          supplier_id: suppliers[0].id,
          sku: 'ROK-MLB-01',
          name: 'Rokok Marlboro Merah',
          unit: 'pack',
          price: 35000.0,
          stock: 15.0,
          min_stock: 3.0
        }
      ],
      { returning: true }
    );
    console.log('Seeded items (curah & kemasan).');

    const today = getTodayDateString();
    await StockIn.bulkCreate([
      { item_id: items[0].id, user_id: adminUser.id, quantity: 50.0, date: today, note: 'Kulakan awal Beras Rojolele' },
      { item_id: items[1].id, user_id: adminUser.id, quantity: 20.0, date: today, note: 'Kulakan awal Beras Setra Ramos' },
      { item_id: items[2].id, user_id: adminUser.id, quantity: 30.0, date: today, note: 'Kulakan Minyak Goreng Curah' },
      { item_id: items[3].id, user_id: adminUser.id, quantity: 20.0, date: today, note: 'Kulakan Gula Pasir' },
      { item_id: items[4].id, user_id: adminUser.id, quantity: 10.0, date: today, note: 'Kulakan Tepung Terigu' },
      { item_id: items[5].id, user_id: adminUser.id, quantity: 150.0, date: today, note: 'Kulakan Telur Ayam Ras' },
      { item_id: items[6].id, user_id: adminUser.id, quantity: 15.0, date: today, note: 'Kulakan Rokok Marlboro' }
    ]);
    console.log('Seeded stock_ins transactions.');

    await StockOut.bulkCreate([
      { item_id: items[1].id, user_id: adminUser.id, quantity: 15.0, purpose: 'penjualan', date: today, note: 'Penjualan grosir ke warung tetangga' },
      { item_id: items[2].id, user_id: adminUser.id, quantity: 4.5, purpose: 'penjualan', date: today, note: 'Penjualan eceran minyak curah' },
      { item_id: items[5].id, user_id: adminUser.id, quantity: 30.0, purpose: 'rusak_kedaluwarsa', date: today, note: 'Telur pecah saat bongkar muatan' }
    ]);
    console.log('Seeded stock_outs transactions.');

    console.log('PostgreSQL database seeding completed successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

seed();
