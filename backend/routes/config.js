const express = require('express');
const router = express.Router();
const Configuration = require('../models/Configuration');
const treeService = require('../services/treeService');
const logger = require('../utils/logger');

// GET - Buscar configuração atual
router.get('/', async (req, res) => {
  try {
    let config = await Configuration.findOne();
    
    if (!config) {
      config = await Configuration.create({});
    }

    res.json(config);
  } catch (error) {
    logger.error('Erro ao buscar configuração:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// PUT - Atualizar configuração
router.put('/', async (req, res) => {
  try {
    const {
      country_code,
      batch_size,
      batch_interval,
      message_interval,
      ignore_duplicates,
      auto_response_active
    } = req.body;

    let config = await Configuration.findOne();
    
    if (!config) {
      config = await Configuration.create(req.body);
    } else {
      await config.update(req.body);
    }

    res.json(config);
  } catch (error) {
    logger.error('Erro ao atualizar configuração:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// POST - Salvar árvore de resposta
router.post('/tree', async (req, res) => {
  try {
    const { name, treeData } = req.body;

    // Validar estrutura da árvore
    const validation = treeService.validateTreeStructure(treeData);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const tree = await treeService.saveTree(name, treeData);
    res.json(tree);
  } catch (error) {
    logger.error('Erro ao salvar árvore:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// GET - Buscar árvore ativa
router.get('/tree', async (req, res) => {
  try {
    const tree = await treeService.getActiveTree();
    res.json(tree || {});
  } catch (error) {
    logger.error('Erro ao buscar árvore:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;
