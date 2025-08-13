const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
  logger.error('Erro na aplicação:', {
    message: err.message,
    stack: err.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent')
  });

  // Erro de validação
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Dados inválidos',
      details: err.details
    });
  }

  // Erro de sequelize
  if (err.name === 'SequelizeError') {
    return res.status(500).json({
      error: 'Erro no banco de dados'
    });
  }

  // Erro padrão
  res.status(err.status || 500).json({
    error: err.message || 'Erro interno do servidor',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

module.exports = errorHandler;
