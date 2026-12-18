module.exports = (sequelize, DataTypes) => {
  const Category = sequelize.define(
    'Category',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
      },
      name: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true
      },
      description: {
        type: DataTypes.STRING(255),
        allowNull: true,
        defaultValue: null
      }
    },
    {
      tableName: 'categories',
      timestamps: true,
      underscored: true
    }
  );

  Category.associate = (models) => {
    Category.hasMany(models.Item, {
      foreignKey: 'category_id',
      as: 'items',
      onDelete: 'RESTRICT'
    });
  };

  return Category;
};
