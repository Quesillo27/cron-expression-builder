'use strict';

const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const config = require('./src/config');
const logger = require('./src/logger');
const router = require('./src/routes');

const app = express();

// ─── Seguridad ─────────────────────────────────────────────────────
app.set('trust proxy', 1);
app.use(helmet());

// ─── Rate Limiting ─────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes. Intenta de nuevo en un minuto.' },
  skip: () => config.nodeEnv === 'test',
});
app.use(limiter);

// ─── Parsing ────────────────────────────────────────────────────────
app.use(express.json({ limit: '50kb' }));

// ─── Logging de requests ────────────────────────────────────────────
if (config.nodeEnv !== 'test') {
  app.use((req, _res, next) => {
    logger.info(`${req.method} ${req.path}`, { ip: req.ip });
    next();
  });
}

// ─── Rutas ──────────────────────────────────────────────────────────
app.use('/', router);

// ─── 404 ────────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error: 'Endpoint no encontrado' }));

// ─── Error handler global ────────────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  logger.error('Error no manejado', { error: err.message, stack: err.stack });
  res.status(500).json({ error: 'Error interno del servidor' });
});

// ─── Iniciar servidor ────────────────────────────────────────────────
if (require.main === module) {
  app.listen(config.port, () => {
    logger.info(`${config.service} v${config.version} corriendo en http://localhost:${config.port}`);
    logger.info(`Documentacion: GET http://localhost:${config.port}/`);
  });
}

module.exports = app;
