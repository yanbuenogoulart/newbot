const MessageHistory = require('../models/MessageHistory');
const Conversation = require('../models/Conversation');
const { Op } = require('sequelize');
const logger = require('../utils/logger');

class MessageService {
    async saveMessage(phoneNumber, message, status = 'sent', mediaPath = null, batchId = null, accountId = null) {
        try {
            await MessageHistory.create({
                phone_number: phoneNumber,
                message_content: message,
                status: status,
                media_path: mediaPath,
                batch_id: batchId,
                account_id: accountId || 'default'
            });
        } catch (error) {
            logger.error('Erro ao salvar mensagem no histórico:', error);
        }
    }

    async getMessageHistory(filters = {}) {
        try {
            const where = {};
            
            if (filters.phoneNumber) {
                where.phone_number = { [Op.like]: `%${filters.phoneNumber}%` };
            }
            
            if (filters.date) {
                where.sent_at = {
                    [Op.gte]: new Date(filters.date),
                    [Op.lt]: new Date(new Date(filters.date).getTime() + 24 * 60 * 60 * 1000)
                };
            }

            const messages = await MessageHistory.findAll({
                where,
                order: [['sent_at', 'DESC']],
                limit: filters.limit || 100
            });

            return messages;
        } catch (error) {
            logger.error('Erro ao buscar histórico de mensagens:', error);
            return [];
        }
    }

    async getStatistics() {
        try {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const totalSent = await MessageHistory.count();
            const todaySent = await MessageHistory.count({
                where: {
                    sent_at: { [Op.gte]: today }
                }
            });

            const successRate = await MessageHistory.count({
                where: { status: 'sent' }
            });

            return {
                totalSent,
                todaySent,
                successRate: totalSent > 0 ? (successRate / totalSent * 100).toFixed(2) : 0
            };
        } catch (error) {
            logger.error('Erro ao buscar estatísticas:', error);
            return { totalSent: 0, todaySent: 0, successRate: 0 };
        }
    }

    async handleIncomingMessage(message, client, io, accountId = 'default') {
        try {
            const phoneNumber = message.from.replace('@c.us', '');
            
            // Salvar mensagem recebida
            await this.saveMessage(phoneNumber, message.body, 'received', null, null, accountId);
            
        } catch (error) {
            logger.error('Erro ao processar mensagem recebida:', error);
        }
    }
}

module.exports = new MessageService();
