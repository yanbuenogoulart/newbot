const express = require('express');
const router = express.Router();

const configRoutes = require('./config');
const messageRoutes = require('./messages');
const conversationRoutes = require('./conversations');
const historyRoutes = require('./history');
const accountRoutes = require('./accounts'); // Novo

router.use('/config', configRoutes);
router.use('/messages', messageRoutes);
router.use('/conversations', conversationRoutes);
router.use('/history', historyRoutes);
router.use('/accounts', accountRoutes); // Novo

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

module.exports = router;
