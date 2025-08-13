const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ResponseTree = sequelize.define('ResponseTree', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  tree_data: {
    type: DataTypes.JSON,
    allowNull: false
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
});

module.exports = ResponseTree;
