const parseDecimal = (value) => (value === null || value === undefined ? null : parseFloat(value));

module.exports = (sequelize, DataTypes) => {
  const StockOut = sequelize.define(
    'StockOut',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      item_id: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      quantity: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        get() {
          return parseDecimal(this.getDataValue('quantity'));
        }
      },
      purpose: {
        type: DataTypes.ENUM('penjualan', 'pemakaian', 'rusak_kedaluwarsa', 'lainnya'),
        allowNull: false
      },
      date: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      note: {
        type: DataTypes.STRING(255),
        allowNull: true,
        defaultValue: null
      }
    },
    {
      tableName: 'stock_outs',
      timestamps: true,
      underscored: true
    }
  );

  StockOut.associate = (models) => {
    StockOut.belongsTo(models.Item, {
      foreignKey: 'item_id',
      as: 'item',
      onDelete: 'RESTRICT'
    });
    StockOut.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'user',
      onDelete: 'RESTRICT'
    });
  };

  return StockOut;
};
