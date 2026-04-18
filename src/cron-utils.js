'use strict';

const cronParser = require('cron-parser');
const cronstrue = require('cronstrue/i18n');
const config = require('./config');

// Lista de timezones válidas (Intl API nativa)
let _validTimezones = null;
function getValidTimezones() {
  if (_validTimezones) return _validTimezones;
  // Intl.supportedValuesOf disponible en Node 18+
  if (typeof Intl.supportedValuesOf === 'function') {
    const ianaTzs = Intl.supportedValuesOf('timeZone');
    // UTC no siempre está incluido en la lista IANA de Intl, lo añadimos explícitamente
    _validTimezones = new Set(['UTC', ...ianaTzs]);
  } else {
    // Fallback: lista de timezones comunes
    _validTimezones = new Set([
      'UTC', 'America/Mexico_City', 'America/New_York', 'America/Los_Angeles',
      'America/Chicago', 'America/Denver', 'America/Bogota', 'America/Lima',
      'America/Santiago', 'America/Buenos_Aires', 'America/Sao_Paulo',
      'Europe/London', 'Europe/Madrid', 'Europe/Paris', 'Europe/Berlin',
      'Europe/Rome', 'Europe/Moscow', 'Asia/Tokyo', 'Asia/Shanghai',
      'Asia/Kolkata', 'Asia/Dubai', 'Asia/Singapore', 'Australia/Sydney',
      'Pacific/Auckland',
    ]);
  }
  return _validTimezones;
}

/**
 * Valida si una timezone es reconocida
 */
function isValidTimezone(tz) {
  if (!tz || typeof tz !== 'string') return false;
  return getValidTimezones().has(tz);
}

/**
 * Calcula las próximas N ejecuciones de una expresión cron
 */
function getNextRuns(expression, count = config.defaultNextCount, tz = config.defaultTimezone) {
  const interval = cronParser.parseExpression(expression, { iterator: true, tz });
  const runs = [];
  for (let i = 0; i < count; i++) {
    const obj = interval.next();
    runs.push(obj.value.toISOString());
    if (obj.done) break;
  }
  return runs;
}

/**
 * Convierte expresión cron a descripción en español
 */
function describeInSpanish(expression) {
  return cronstrue.toString(expression, { locale: 'es' });
}

/**
 * Parsea expresión cron en un objeto de partes etiquetadas
 */
function parseCronParts(expression) {
  const parts = expression.trim().split(/\s+/);
  const labels = ['minuto', 'hora', 'día_del_mes', 'mes', 'día_de_la_semana'];
  const result = {};
  parts.forEach((p, i) => {
    if (labels[i]) result[labels[i]] = p;
  });
  return result;
}

/**
 * Valida sintácticamente una expresión cron (no lanza, retorna objeto)
 */
function validateExpression(expression) {
  if (!expression || typeof expression !== 'string') {
    return { valid: false, error: 'expression debe ser un string no vacío' };
  }
  const expr = expression.trim();
  if (!expr) {
    return { valid: false, error: 'expression no puede estar vacía' };
  }
  try {
    cronParser.parseExpression(expr);
    return { valid: true, expression: expr };
  } catch (err) {
    return { valid: false, expression: expr, error: err.message };
  }
}

/**
 * Compara dos expresiones cron y retorna análisis de diferencias
 */
function compareExpressions(expr1, expr2, count = 5, tz = config.defaultTimezone) {
  const v1 = validateExpression(expr1);
  const v2 = validateExpression(expr2);

  if (!v1.valid) throw new Error(`expression_a inválida: ${v1.error}`);
  if (!v2.valid) throw new Error(`expression_b inválida: ${v2.error}`);

  const runs1 = getNextRuns(v1.expression, count, tz);
  const runs2 = getNextRuns(v2.expression, count, tz);

  const desc1 = describeInSpanish(v1.expression);
  const desc2 = describeInSpanish(v2.expression);

  // Calcular diferencias de tiempo entre próximas ejecuciones
  const timeDiffs = runs1.map((r1, i) => {
    const r2 = runs2[i];
    if (!r2) return null;
    const diffMs = new Date(r2).getTime() - new Date(r1).getTime();
    return {
      run_a: r1,
      run_b: r2,
      diff_seconds: Math.round(diffMs / 1000),
      diff_human: formatDuration(Math.abs(diffMs)),
      b_is_later: diffMs > 0,
    };
  }).filter(Boolean);

  const areIdentical = v1.expression === v2.expression;
  const partsIdentical = JSON.stringify(parseCronParts(v1.expression)) === JSON.stringify(parseCronParts(v2.expression));

  return {
    expression_a: { expression: v1.expression, description: desc1, parts: parseCronParts(v1.expression) },
    expression_b: { expression: v2.expression, description: desc2, parts: parseCronParts(v2.expression) },
    are_identical: areIdentical,
    parts_identical: partsIdentical,
    timezone: tz,
    comparison: timeDiffs,
  };
}

/**
 * Formatea una duración en ms a string legible
 */
function formatDuration(ms) {
  if (ms < 1000) return `${ms}ms`;
  const s = Math.floor(ms / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ${m % 60}m`;
  const d = Math.floor(h / 24);
  return `${d}d ${h % 24}h`;
}

/**
 * Retorna lista de timezones disponibles
 */
function listTimezones() {
  return Array.from(getValidTimezones()).sort();
}

const PRESETS = [
  { label: 'Cada minuto',               cron: '* * * * *',      category: 'frecuente' },
  { label: 'Cada 5 minutos',            cron: '*/5 * * * *',    category: 'frecuente' },
  { label: 'Cada 10 minutos',           cron: '*/10 * * * *',   category: 'frecuente' },
  { label: 'Cada 15 minutos',           cron: '*/15 * * * *',   category: 'frecuente' },
  { label: 'Cada 30 minutos',           cron: '*/30 * * * *',   category: 'frecuente' },
  { label: 'Cada hora',                 cron: '0 * * * *',      category: 'horario' },
  { label: 'Cada 2 horas',              cron: '0 */2 * * *',    category: 'horario' },
  { label: 'Cada 6 horas',              cron: '0 */6 * * *',    category: 'horario' },
  { label: 'Cada 12 horas',             cron: '0 */12 * * *',   category: 'horario' },
  { label: 'Cada día a medianoche',     cron: '0 0 * * *',      category: 'diario' },
  { label: 'Cada día a las 6 AM',       cron: '0 6 * * *',      category: 'diario' },
  { label: 'Cada día a las 8 AM',       cron: '0 8 * * *',      category: 'diario' },
  { label: 'Cada día a las 12 PM',      cron: '0 12 * * *',     category: 'diario' },
  { label: 'Cada día a las 6 PM',       cron: '0 18 * * *',     category: 'diario' },
  { label: 'Lunes a viernes a las 9 AM',cron: '0 9 * * 1-5',    category: 'semanal' },
  { label: 'Cada lunes a las 9 AM',     cron: '0 9 * * 1',      category: 'semanal' },
  { label: 'Cada domingo a medianoche', cron: '0 0 * * 0',      category: 'semanal' },
  { label: 'Primer día del mes',        cron: '0 0 1 * *',      category: 'mensual' },
  { label: 'Último día del mes',        cron: '0 0 28-31 * *',  category: 'mensual' },
  { label: 'Primer lunes del mes',      cron: '0 9 1-7 * 1',    category: 'mensual' },
  { label: 'Cada trimestre',            cron: '0 0 1 */3 *',    category: 'especial' },
  { label: 'Año nuevo (1 enero)',       cron: '0 0 1 1 *',      category: 'especial' },
];

module.exports = {
  getNextRuns,
  describeInSpanish,
  parseCronParts,
  validateExpression,
  compareExpressions,
  formatDuration,
  listTimezones,
  isValidTimezone,
  PRESETS,
};
