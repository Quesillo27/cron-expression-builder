'use strict';

const config = {
  port: parseInt(process.env.PORT, 10) || 3456,
  nodeEnv: process.env.NODE_ENV || 'development',
  defaultTimezone: process.env.DEFAULT_TZ || 'America/Mexico_City',
  defaultNextCount: 5,
  maxNextCount: 50,
  maxBatchSize: 10,
  rateLimitWindowMs: 60 * 1000,        // 1 minuto
  rateLimitMaxRequests: 100,            // 100 req/min por IP
  service: 'cron-expression-builder',
  version: '1.1.0',
};

module.exports = config;
