'use strict';

const express = require('express');
const cronParser = require('cron-parser');
const cronstrue = require('cronstrue/i18n');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3456;

// ─── Utilidades ───────────────────────────────────────────────

function getNextRuns(expression, count = 5, tz = 'America/Mexico_City') {
  const interval = cronParser.parseExpression(expression, {
    iterator: true,
    tz,
  });
  const runs = [];
  for (let i = 0; i < count; i++) {
    const obj = interval.next();
    runs.push(obj.value.toISOString());
    if (obj.done) break;
  }
  return runs;
}

function describeInSpanish(expression) {
  // cronstrue soporta español ('es')
  return cronstrue.toString(expression, { locale: 'es' });
}

function parseCronParts(expression) {
  const parts = expression.trim().split(/\s+/);
  const labels = ['minuto', 'hora', 'día_del_mes', 'mes', 'día_de_la_semana'];
  const result = {};
  parts.forEach((p, i) => {
    if (labels[i]) result[labels[i]] = p;
  });
  return result;
}

const PRESETS = [
  { label: 'Cada minuto',              cron: '* * * * *' },
  { label: 'Cada 5 minutos',           cron: '*/5 * * * *' },
  { label: 'Cada 15 minutos',          cron: '*/15 * * * *' },
  { label: 'Cada 30 minutos',          cron: '*/30 * * * *' },
  { label: 'Cada hora',                cron: '0 * * * *' },
  { label: 'Cada día a medianoche',    cron: '0 0 * * *' },
  { label: 'Cada día a las 8 AM',      cron: '0 8 * * *' },
  { label: 'Cada lunes a las 9 AM',    cron: '0 9 * * 1' },
  { label: 'Primer día del mes',       cron: '0 0 1 * *' },
  { label: 'Cada domingo a medianoche',cron: '0 0 * * 0' },
];

// ─── Rutas ────────────────────────────────────────────────────

// GET /health
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'cron-expression-builder', port: PORT });
});

// POST /validate
// Body: { "expression": "*/5 * * * *" }
// Valida si la expresión cron es sintácticamente correcta
app.post('/validate', (req, res) => {
  const { expression } = req.body || {};
  if (!expression) {
    return res.status(400).json({ error: 'El campo "expression" es requerido' });
  }
  try {
    cronParser.parseExpression(expression.trim());
    return res.json({ valid: true, expression: expression.trim() });
  } catch (err) {
    return res.json({ valid: false, expression: expression.trim(), error: err.message });
  }
});

// POST /explain
// Body: { "expression": "0 8 * * 1-5", "timezone": "America/Mexico_City", "next": 5 }
// Explica la expresión en español y retorna próximas ejecuciones
app.post('/explain', (req, res) => {
  const { expression, timezone = 'America/Mexico_City', next = 5 } = req.body || {};
  if (!expression) {
    return res.status(400).json({ error: 'El campo "expression" es requerido' });
  }
  const expr = expression.trim();
  try {
    const description = describeInSpanish(expr);
    const nextCount = Math.min(Math.max(parseInt(next, 10) || 5, 1), 20);
    const nextRuns = getNextRuns(expr, nextCount, timezone);
    const parts = parseCronParts(expr);
    return res.json({
      expression: expr,
      description,
      parts,
      timezone,
      next_runs: nextRuns,
    });
  } catch (err) {
    return res.status(400).json({ error: err.message, expression: expr });
  }
});

// GET /presets
// Lista de expresiones cron comunes con descripción en español
app.get('/presets', (_req, res) => {
  const result = PRESETS.map((p) => {
    let description = '';
    try { description = describeInSpanish(p.cron); } catch (_) { description = p.label; }
    return { label: p.label, cron: p.cron, description };
  });
  res.json({ presets: result });
});

// POST /next-runs
// Body: { "expression": "0 9 * * 1", "count": 10, "timezone": "UTC" }
// Solo retorna próximas N ejecuciones
app.post('/next-runs', (req, res) => {
  const { expression, count = 5, timezone = 'UTC' } = req.body || {};
  if (!expression) {
    return res.status(400).json({ error: 'El campo "expression" es requerido' });
  }
  const expr = expression.trim();
  const n = Math.min(Math.max(parseInt(count, 10) || 5, 1), 50);
  try {
    const runs = getNextRuns(expr, n, timezone);
    return res.json({ expression: expr, timezone, count: runs.length, next_runs: runs });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

// POST /generate
// Body: { "minute": "*/5", "hour": "*", "day": "*", "month": "*", "weekday": "*" }
// Construye expresión cron desde partes individuales y la explica
app.post('/generate', (req, res) => {
  const {
    minute = '*',
    hour = '*',
    day = '*',
    month = '*',
    weekday = '*',
    timezone = 'UTC',
  } = req.body || {};

  const expression = `${minute} ${hour} ${day} ${month} ${weekday}`;
  try {
    cronParser.parseExpression(expression, { tz: timezone });
    const description = describeInSpanish(expression);
    const nextRuns = getNextRuns(expression, 5, timezone);
    return res.json({
      expression,
      description,
      parts: { minuto: minute, hora: hour, día_del_mes: day, mes: month, día_de_la_semana: weekday },
      timezone,
      next_runs: nextRuns,
    });
  } catch (err) {
    return res.status(400).json({ error: err.message, expression });
  }
});

// GET / — documentación inline
app.get('/', (_req, res) => {
  res.json({
    service: 'cron-expression-builder',
    version: '1.0.0',
    endpoints: [
      { method: 'GET',  path: '/health',    description: 'Health check' },
      { method: 'GET',  path: '/presets',   description: 'Lista de expresiones cron comunes' },
      { method: 'POST', path: '/validate',  description: 'Valida una expresión cron', body: { expression: 'string' } },
      { method: 'POST', path: '/explain',   description: 'Explica cron en español con próximas ejecuciones', body: { expression: 'string', timezone: 'string (opt)', next: 'number (opt)' } },
      { method: 'POST', path: '/next-runs', description: 'Retorna próximas N ejecuciones', body: { expression: 'string', count: 'number (opt)', timezone: 'string (opt)' } },
      { method: 'POST', path: '/generate',  description: 'Construye expresión desde partes individuales', body: { minute: '*', hour: '*', day: '*', month: '*', weekday: '*' } },
    ],
  });
});

// 404
app.use((_req, res) => res.status(404).json({ error: 'Endpoint no encontrado' }));

app.listen(PORT, () => {
  console.log(`✅ cron-expression-builder corriendo en http://localhost:${PORT}`);
  console.log(`📖 Documentación: GET http://localhost:${PORT}/`);
});

module.exports = app;
