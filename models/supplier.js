module.exports = (sequelize, DataTypes) => {
  const Supplier = sequelize.define(
    'Supplier',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false
      },
      phone: {
        type: DataTypes.STRING(15),
        allowNull: false
      },
      email: {
        type: DataTypes.STRING(100),
        allowNull: true,
        defaultValue: null
      },
      address: {
        type: DataTypes.STRING(255),
        allowNull: true,
        defaultValue: null
      }
    },
    {
      tableName: 'suppliers',
      timestamps: true,
      underscored: true
    }
  );

  Supplier.associate = (models) => {
    Supplier.hasMany(models.Item, {
      foreignKey: 'supplier_id',
      as: 'items',
      onDelete: 'RESTRICT'
    });
  };

  return Supplier;
};
