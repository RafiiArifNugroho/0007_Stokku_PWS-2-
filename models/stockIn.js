const parseDecimal = (value) => (value === null || value === undefined ? null : parseFloat(value));

module.exports = (sequelize, DataTypes) => {
  const StockIn = sequelize.define(
    'StockIn',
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
      tableName: 'stock_ins',
      timestamps: true,
      underscored: true
    }
  );

  StockIn.associate = (models) => {
    StockIn.belongsTo(models.Item, {
      foreignKey: 'item_id',
      as: 'item',
      onDelete: 'RESTRICT'
    });
    StockIn.belongsTo(models.User, {
      foreignKey: 'user_id',
      as: 'user',
      onDelete: 'RESTRICT'
    });
  };

  return StockIn;
};
