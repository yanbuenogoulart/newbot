const express = require('express');
const router = express.Router();
const Conversation = require('../models/Conversation');
const logger = require('../utils/logger');

// GET - Listar conversas ativas
router.get('/', async (req, res) => {
  try {
    const conversations = await Conversation.findAll({
      where: { is_active: true },
      order: [['last_interaction', 'DESC']]
    });

    res.json(conversations);
  } catch (error) {
    logger.error('Erro ao buscar conversas:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// POST - Encerrar conversa específica
router.post('/end/:phoneNumber', async (req, res) => {
  try {
    const { phoneNumber } = req.params;
    
    await Conversation.update(
      { is_active: false },
      { where: { phone_number: phoneNumber, is_active: true } }
    );

    req.io.emit('conversation_ended', { phoneNumber });

    res.json({ message: 'Conversa encerrada com sucesso' });
  } catch (error) {
    logger.error('Erro ao encerrar conversa:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// POST - Encerrar todas as conversas
router.post('/end-all', async (req, res) => {
  try {
    const result = await Conversation.update(
      { is_active: false },
      { where: { is_active: true } }
    );

    req.io.emit('all_conversations_ended', { count: result[0] });

    res.json({ message: `${result[0]} conversas encerradas` });
  } catch (error) {
    logger.error('Erro ao encerrar todas as conversas:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// GET - Estatísticas das conversas
router.get('/stats', async (req, res) => {
  try {
    const totalActive = await Conversation.count({
      where: { is_active: true }
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayStarted = await Conversation.count({
      where: { 
        started_at: { [Op.gte]: today }
      }
    });

    res.json({
      totalActive,
      todayStarted,
      averageResponseTime: '2m 30s' // Calcular dinamicamente
    });
  } catch (error) {
    logger.error('Erro ao buscar estatísticas das conversas:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;
