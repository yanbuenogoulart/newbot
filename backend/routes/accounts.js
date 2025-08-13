const express = require('express');
const router = express.Router();
const whatsappMultiService = require('../services/whatsappService');
const logger = require('../utils/logger');

// GET - Listar todas as contas/sessões
router.get('/', (req, res) => {
    try {
        const sessions = whatsappMultiService.getAllSessions();
        res.json(sessions);
    } catch (error) {
        logger.error('Erro ao listar contas:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// POST - Criar nova conta/sessão
router.post('/', async (req, res) => {
    try {
        const { accountId, accountName } = req.body;

        if (!accountId || !accountName) {
            return res.status(400).json({ 
                error: 'accountId e accountName são obrigatórios' 
            });
        }

        const result = await whatsappMultiService.createSession(accountId, accountName);
        res.json(result);
    } catch (error) {
        logger.error('Erro ao criar conta:', error);
        res.status(500).json({ error: error.message });
    }
});

// DELETE - Remover conta/sessão
router.delete('/:accountId', async (req, res) => {
    try {
        const { accountId } = req.params;
        const result = await whatsappMultiService.destroySession(accountId);
        res.json(result);
    } catch (error) {
        logger.error('Erro ao remover conta:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET - Status de uma conta específica
router.get('/:accountId/status', (req, res) => {
    try {
        const { accountId } = req.params;
        const status = whatsappMultiService.getSessionStatus(accountId);
        
        if (!status) {
            return res.status(404).json({ error: 'Conta não encontrada' });
        }

        res.json(status);
    } catch (error) {
        logger.error('Erro ao buscar status da conta:', error);
        res.status(500).json({ error: 'Erro interno do servidor' });
    }
});

// POST - Enviar mensagem de uma conta específica
router.post('/:accountId/send', async (req, res) => {
    try {
        const { accountId } = req.params;
        const { number, message } = req.body;

        if (!number || !message) {
            return res.status(400).json({ 
                error: 'Número e mensagem são obrigatórios' 
            });
        }

        const result = await whatsappMultiService.sendMessage(accountId, number, message);
        res.json(result);
    } catch (error) {
        logger.error('Erro ao enviar mensagem:', error);
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
