module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    'User',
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
      email: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true
      },
      password_hash: {
        type: DataTypes.STRING(255),
        allowNull: false
      },
      role: {
        type: DataTypes.ENUM('admin', 'staf'),
        allowNull: false,
        defaultValue: 'staf'
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
      }
    },
    {
      tableName: 'users',
      timestamps: true,
      underscored: true
    }
  );

  User.associate = (models) => {
    User.hasMany(models.StockIn, {
      foreignKey: 'user_id',
      as: 'stock_ins',
      onDelete: 'RESTRICT'
    });
    User.hasMany(models.StockOut, {
      foreignKey: 'user_id',
      as: 'stock_outs',
      onDelete: 'RESTRICT'
    });
    User.hasMany(models.RefreshToken, {
      foreignKey: 'user_id',
      as: 'refresh_tokens',
      onDelete: 'CASCADE'
    });
  };

  return User;
};
