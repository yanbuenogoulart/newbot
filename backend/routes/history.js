const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const MessageHistory = require('../models/MessageHistory');
const messageService = require('../services/messageService');
const logger = require('../utils/logger');

// GET - Buscar histórico de mensagens
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 50, phoneNumber, date, status } = req.query;
    
    const where = {};
    
    if (phoneNumber) {
      where.phone_number = { [Op.like]: `%${phoneNumber}%` };
    }
    
    if (date) {
      const startDate = new Date(date);
      const endDate = new Date(startDate.getTime() + 24 * 60 * 60 * 1000);
      where.sent_at = { [Op.between]: [startDate, endDate] };
    }
    
    if (status) {
      where.status = status;
    }

    const offset = (page - 1) * limit;

    const { count, rows } = await MessageHistory.findAndCountAll({
      where,
      order: [['sent_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json({
      messages: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        pages: Math.ceil(count / limit),
        limit: parseInt(limit)
      }
    });
  } catch (error) {
    logger.error('Erro ao buscar histórico:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// GET - Buscar por número específico
router.get('/search/:phoneNumber', async (req, res) => {
  try {
    const { phoneNumber } = req.params;
    
    const messages = await MessageHistory.findAll({
      where: { phone_number: phoneNumber },
      order: [['sent_at', 'DESC']],
      limit: 100
    });

    res.json(messages);
  } catch (error) {
    logger.error('Erro ao buscar mensagens do número:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// GET - Estatísticas do histórico
router.get('/stats', async (req, res) => {
  try {
    const stats = await messageService.getStatistics();
    res.json(stats);
  } catch (error) {
    logger.error('Erro ao buscar estatísticas:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// DELETE - Limpar histórico antigo
router.delete('/cleanup', async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - parseInt(days));

    const result = await MessageHistory.destroy({
      where: {
        sent_at: { [Op.lt]: cutoffDate }
      }
    });

    res.json({ message: `${result} registros removidos` });
  } catch (error) {
    logger.error('Erro ao limpar histórico:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;
