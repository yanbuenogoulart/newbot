const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Configuration = sequelize.define('Configuration', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  country_code: {
    type: DataTypes.STRING(3),
    defaultValue: '55'
  },
  batch_size: {
    type: DataTypes.INTEGER,
    defaultValue: 10
  },
  batch_interval: {
    type: DataTypes.INTEGER,
    defaultValue: 5
  },
  message_interval: {
    type: DataTypes.INTEGER,
    defaultValue: 3
  },
  ignore_duplicates: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  auto_response_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  }
});

module.exports = Configuration;
