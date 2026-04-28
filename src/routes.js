'use strict';

const express = require('express');
const {
  getNextRuns,
  describeInSpanish,
  parseCronParts,
  validateExpression,
  compareExpressions,
  listTimezones,
  isValidTimezone,
  PRESETS,
} = require('./cron-utils');
const config = require('./config');

const router = express.Router();

// ─── Helpers ────────────────────────────────────────────────────

function resolveTimezone(tz) {
  if (tz === undefined || tz === null) {
    return { timezone: config.defaultTimezone };
  }

  if (typeof tz !== 'string') {
    return { error: 'El campo "timezone" debe ser un string válido' };
  }

  const timezone = tz.trim() || config.defaultTimezone;
  if (!isValidTimezone(timezone)) {
    return { error: `Timezone inválida: "${timezone}". Consulta GET /timezones para la lista completa.` };
  }
  return { timezone };
}

function resolveCount(raw, max = config.maxNextCount) {
  const n = parseInt(raw, 10);
  if (isNaN(n) || n < 1) return config.defaultNextCount;
  return Math.min(n, max);
}

// ─── GET / — documentación ───────────────────────────────────────

router.get('/', (_req, res) => {
  res.json({
    service: config.service,
    version: config.version,
    endpoints: [
      { method: 'GET',  path: '/health',          description: 'Health check con uptime y memoria' },
      { method: 'GET',  path: '/',                description: 'Documentación inline de la API' },
      { method: 'GET',  path: '/presets',         description: 'Lista de expresiones cron comunes', query: { category: 'string (opt)' } },
      { method: 'GET',  path: '/timezones',       description: 'Lista de timezones válidas', query: { search: 'string (opt)' } },
      { method: 'POST', path: '/validate',        description: 'Valida sintaxis de una expresión cron', body: { expression: 'string' } },
      { method: 'POST', path: '/explain',         description: 'Explica cron en español con próximas ejecuciones', body: { expression: 'string', timezone: 'string (opt)', next: 'number 1-20 (opt)' } },
      { method: 'POST', path: '/next-runs',       description: 'Retorna próximas N ejecuciones (máx 50)', body: { expression: 'string', count: 'number (opt)', timezone: 'string (opt)' } },
      { method: 'POST', path: '/generate',        description: 'Construye expresión desde partes individuales', body: { minute: '*', hour: '*', day: '*', month: '*', weekday: '*', timezone: 'string (opt)' } },
      { method: 'POST', path: '/compare',         description: 'Compara dos expresiones cron', body: { expression_a: 'string', expression_b: 'string', count: 'number (opt)', timezone: 'string (opt)' } },
      { method: 'POST', path: '/batch/explain',   description: 'Explica múltiples expresiones (máx 10)', body: { expressions: ['string'] } },
    ],
  });
});

// ─── GET /health ─────────────────────────────────────────────────

router.get('/health', (_req, res) => {
  const mem = process.memoryUsage();
  res.json({
    status: 'ok',
    service: config.service,
    version: config.version,
    port: config.port,
    uptime_seconds: Math.round(process.uptime()),
    memory: {
      rss_mb:      Math.round(mem.rss / 1024 / 1024 * 10) / 10,
      heap_used_mb: Math.round(mem.heapUsed / 1024 / 1024 * 10) / 10,
      heap_total_mb: Math.round(mem.heapTotal / 1024 / 1024 * 10) / 10,
    },
    node_version: process.version,
    timestamp: new Date().toISOString(),
  });
});

// ─── GET /presets ─────────────────────────────────────────────────

router.get('/presets', (req, res) => {
  const { category, search } = req.query;
  let presets = PRESETS;

  if (category) {
    presets = presets.filter(p => p.category === category.toLowerCase());
  }
  if (search) {
    const q = search.toLowerCase();
    presets = presets.filter(p => p.label.toLowerCase().includes(q) || p.cron.includes(q));
  }

  const result = presets.map((p) => {
    let description = '';
    try { description = describeInSpanish(p.cron); } catch (_) { description = p.label; }
    return { label: p.label, cron: p.cron, category: p.category, description };
  });

  const categories = [...new Set(PRESETS.map(p => p.category))];
  res.json({ total: result.length, categories, presets: result });
});

// ─── GET /timezones ───────────────────────────────────────────────

router.get('/timezones', (req, res) => {
  const { search } = req.query;
  let timezones = listTimezones();
  if (search) {
    const q = search.toLowerCase();
    timezones = timezones.filter(tz => tz.toLowerCase().includes(q));
  }
  res.json({ total: timezones.length, timezones });
});

// ─── POST /validate ───────────────────────────────────────────────

router.post('/validate', (req, res) => {
  const { expression } = req.body || {};
  if (!expression) {
    return res.status(400).json({ error: 'El campo "expression" es requerido' });
  }
  const result = validateExpression(expression);
  if (result.valid) {
    // También proveer descripción en válido
    try {
      result.description = describeInSpanish(result.expression);
      result.parts = parseCronParts(result.expression);
    } catch (_) { /* opcional */ }
  }
  return res.json(result);
});

// ─── POST /explain ────────────────────────────────────────────────

router.post('/explain', (req, res) => {
  const { expression, timezone, next } = req.body || {};
  if (!expression) {
    return res.status(400).json({ error: 'El campo "expression" es requerido' });
  }
  const expr = expression.trim();

  const tzResult = resolveTimezone(timezone);
  if (tzResult.error) return res.status(400).json({ error: tzResult.error });

  const nextCount = resolveCount(next, 20);

  try {
    const description = describeInSpanish(expr);
    const nextRuns = getNextRuns(expr, nextCount, tzResult.timezone);
    const parts = parseCronParts(expr);
    return res.json({
      expression: expr,
      description,
      parts,
      timezone: tzResult.timezone || config.defaultTimezone,
      next_runs: nextRuns,
    });
  } catch (err) {
    return res.status(400).json({ error: err.message, expression: expr });
  }
});

// ─── POST /next-runs ──────────────────────────────────────────────

router.post('/next-runs', (req, res) => {
  const { expression, count, timezone } = req.body || {};
  if (!expression) {
    return res.status(400).json({ error: 'El campo "expression" es requerido' });
  }
  const expr = expression.trim();

  const tzResult = resolveTimezone(timezone);
  if (tzResult.error) return res.status(400).json({ error: tzResult.error });

  const n = resolveCount(count, config.maxNextCount);

  try {
    const runs = getNextRuns(expr, n, tzResult.timezone);
    return res.json({ expression: expr, timezone: tzResult.timezone, count: runs.length, next_runs: runs });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// ─── POST /generate ───────────────────────────────────────────────

router.post('/generate', (req, res) => {
  const {
    minute = '*',
    hour = '*',
    day = '*',
    month = '*',
    weekday = '*',
    timezone,
  } = req.body || {};

  const tzResult = resolveTimezone(timezone);
  if (tzResult.error) return res.status(400).json({ error: tzResult.error });

  // Validar que cada parte sea string
  for (const [field, val] of Object.entries({ minute, hour, day, month, weekday })) {
    if (typeof val !== 'string' && typeof val !== 'number') {
      return res.status(400).json({ error: `El campo "${field}" debe ser string o número` });
    }
  }

  const expression = `${minute} ${hour} ${day} ${month} ${weekday}`;
  try {
    const validation = validateExpression(expression);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error, expression });
    }
    const description = describeInSpanish(expression);
    const nextRuns = getNextRuns(expression, config.defaultNextCount, tzResult.timezone);
    return res.json({
      expression,
      description,
      parts: { minuto: String(minute), hora: String(hour), día_del_mes: String(day), mes: String(month), día_de_la_semana: String(weekday) },
      timezone: tzResult.timezone,
      next_runs: nextRuns,
    });
  } catch (err) {
    return res.status(400).json({ error: err.message, expression });
  }
});

// ─── POST /compare ────────────────────────────────────────────────

router.post('/compare', (req, res) => {
  const { expression_a, expression_b, count, timezone } = req.body || {};

  if (!expression_a) return res.status(400).json({ error: 'El campo "expression_a" es requerido' });
  if (!expression_b) return res.status(400).json({ error: 'El campo "expression_b" es requerido' });

  const tzResult = resolveTimezone(timezone);
  if (tzResult.error) return res.status(400).json({ error: tzResult.error });

  const n = resolveCount(count, 10);

  try {
    const result = compareExpressions(expression_a, expression_b, n, tzResult.timezone);
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// ─── POST /batch/explain ──────────────────────────────────────────

router.post('/batch/explain', (req, res) => {
  const { expressions, timezone } = req.body || {};

  if (!Array.isArray(expressions) || expressions.length === 0) {
    return res.status(400).json({ error: 'El campo "expressions" debe ser un array no vacío' });
  }
  if (expressions.length > config.maxBatchSize) {
    return res.status(400).json({ error: `El batch no puede superar ${config.maxBatchSize} expresiones` });
  }

  const tzResult = resolveTimezone(timezone);
  if (tzResult.error) return res.status(400).json({ error: tzResult.error });

  const results = expressions.map((expression) => {
    if (typeof expression !== 'string') {
      return { expression, error: 'expression debe ser un string', ok: false };
    }
    const expr = expression.trim();
    try {
      const description = describeInSpanish(expr);
      const nextRuns = getNextRuns(expr, 3, tzResult.timezone);
      const parts = parseCronParts(expr);
      return { expression: expr, description, parts, next_runs: nextRuns, ok: true };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      return { expression: expr, error: errMsg || 'Expresión inválida', ok: false };
    }
  });

  const successful = results.filter(r => r.ok).length;
  return res.json({
    total: expressions.length,
    successful,
    failed: expressions.length - successful,
    timezone: tzResult.timezone,
    results,
  });
});

module.exports = router;
