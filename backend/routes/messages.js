const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const whatsappMultiService = require('../services/whatsappService');
const messageService = require('../services/messageService');
const Configuration = require('../models/Configuration');
const MessageHistory = require('../models/MessageHistory');
const logger = require('../utils/logger');

// Configurar multer para upload de mídia
const uploadDir = path.join(__dirname, '../uploads/media/');

// Criar diretório se não existir
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage,
    limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
    fileFilter: (req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif|mp4|mp3|wav|pdf/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Tipo de arquivo não permitido'));
        }
    }
});

// POST - Enviar mensagem única
router.post('/send', upload.single('media'), async (req, res) => {
    try {
        const { number, message } = req.body;
        const mediaPath = req.file ? req.file.path : null;

        if (!number || !message) {
            return res.status(400).json({ error: 'Número e mensagem são obrigatórios' });
        }

        const result = await whatsappMultiService.sendMessage('default', number, message, mediaPath);
        
        // Salvar no histórico
        await messageService.saveMessage(number, message, result.success ? 'sent' : 'failed', mediaPath);

        res.json(result);
    } catch (error) {
        logger.error('Erro ao enviar mensagem:', error);
        res.status(500).json({ error: error.message });
    }
});

// POST - Enviar mensagens em lote com múltiplas contas
router.post('/batch', upload.single('media'), async (req, res) => {
    try {
        const { numbers, message, accountIds } = req.body;
        const mediaPath = req.file ? req.file.path : null;

        if (!numbers || !Array.isArray(JSON.parse(numbers || '[]')) || !message) {
            return res.status(400).json({ 
                error: 'Lista de números e mensagem são obrigatórios' 
            });
        }

        // Parse numbers if it's a string
        const numberList = typeof numbers === 'string' ? JSON.parse(numbers) : numbers;
        const accountList = accountIds ? (typeof accountIds === 'string' ? JSON.parse(accountIds) : accountIds) : ['default'];

        // Buscar configuração
        const config = await Configuration.findOne();
        
        // Filtrar números duplicados se configurado
        let filteredNumbers = numberList;
        if (config && config.ignore_duplicates) {
            const sentNumbers = await MessageHistory.findAll({
                where: { phone_number: numberList },
                attributes: ['phone_number']
            });
            const sentNumbersList = sentNumbers.map(item => item.phone_number);
            filteredNumbers = numberList.filter(num => !sentNumbersList.includes(num));
        }

        // Iniciar envio em background
        whatsappMultiService.sendBatchMessages(accountList, filteredNumbers, message, mediaPath, config)
            .then(results => {
                // Salvar resultados no histórico
                results.forEach(async (result) => {
                    await messageService.saveMessage(
                        result.number, 
                        message, 
                        result.success ? 'sent' : 'failed', 
                        mediaPath,
                        result.batchId,
                        result.accountId
                    );
                });
            })
            .catch(error => {
                logger.error('Erro no envio em lote:', error);
            });

        res.json({ 
            message: 'Envio iniciado', 
            totalNumbers: filteredNumbers.length,
            excludedDuplicates: numberList.length - filteredNumbers.length,
            accountsUsed: accountList.length
        });
    } catch (error) {
        logger.error('Erro ao enviar lote:', error);
        res.status(500).json({ error: error.message });
    }
});

// GET - Status do WhatsApp
router.get('/status', (req, res) => {
    try {
        const sessions = whatsappMultiService.getAllSessions();
        const hasConnected = sessions.some(session => session.isReady);
        
        res.json({
            isReady: hasConnected,
            qrCode: null,
            sessions: sessions.length,
            connected: sessions.filter(s => s.isReady).length
        });
    } catch (error) {
        res.json({
            isReady: false,
            qrCode: null,
            sessions: 0,
            connected: 0
        });
    }
});

module.exports = router;
