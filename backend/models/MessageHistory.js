const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const MessageHistory = sequelize.define('MessageHistory', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    phone_number: {
        type: DataTypes.STRING(15),
        allowNull: false,
        index: true
    },
    message_content: {
        type: DataTypes.TEXT,
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('sent', 'delivered', 'read', 'failed', 'received'),
        defaultValue: 'sent'
    },
    sent_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    media_path: {
        type: DataTypes.STRING(500),
        allowNull: true
    },
    batch_id: {
        type: DataTypes.STRING(100),
        allowNull: true
    },
    account_id: {
        type: DataTypes.STRING(50),
        allowNull: true,
        defaultValue: 'default'
    }
});

module.exports = MessageHistory;
