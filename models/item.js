const parseDecimal = (value) => (value === null || value === undefined ? null : parseFloat(value));

module.exports = (sequelize, DataTypes) => {
  const Item = sequelize.define(
    'Item',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      category_id: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      supplier_id: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      sku: {
        type: DataTypes.STRING(30),
        allowNull: false,
        unique: true
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false
      },
      unit: {
        type: DataTypes.ENUM('kg', 'liter', 'karung', 'sak', 'dus', 'pack', 'pcs', 'butir'),
        allowNull: false
      },
      price: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        get() {
          return parseDecimal(this.getDataValue('price'));
        }
      },
      stock: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0.0,
        get() {
          return parseDecimal(this.getDataValue('stock'));
        }
      },
      min_stock: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0.0,
        get() {
          return parseDecimal(this.getDataValue('min_stock'));
        }
      }
    },
    {
      tableName: 'items',
      timestamps: true,
      underscored: true
    }
  );

  Item.associate = (models) => {
    Item.belongsTo(models.Category, {
      foreignKey: 'category_id',
      as: 'category',
      onDelete: 'RESTRICT'
    });
    Item.belongsTo(models.Supplier, {
      foreignKey: 'supplier_id',
      as: 'supplier',
      onDelete: 'RESTRICT'
    });
    Item.hasMany(models.StockIn, {
      foreignKey: 'item_id',
      as: 'stock_ins',
      onDelete: 'RESTRICT'
    });
    Item.hasMany(models.StockOut, {
      foreignKey: 'item_id',
      as: 'stock_outs',
      onDelete: 'RESTRICT'
    });
  };

  return Item;
};
