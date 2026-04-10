'use strict';
/**
 * Smoke tests para cron-expression-builder
 * Verifica que el servidor arranca y todos los endpoints responden correctamente.
 * Ejecutar: node tests/smoke.test.js
 */

const http = require('http');

// Forzar puerto de test
process.env.PORT = '13456';

const app = require('../server');

let PASS = 0;
let FAIL = 0;
const ERRORS = [];

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ ${message}`);
    PASS++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    FAIL++;
    ERRORS.push(message);
  }
}

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: 'localhost',
      port: 13456,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
    };
    const req = http.request(opts, (res) => {
      let raw = '';
      res.on('data', (chunk) => (raw += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(raw) });
        } catch {
          resolve({ status: res.statusCode, body: raw });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

async function runTests() {
  // Esperar a que el servidor arranque
  await new Promise((r) => setTimeout(r, 300));

  console.log('\n🧪 Smoke tests — cron-expression-builder\n');

  // Test 1: GET /health
  console.log('Test 1: GET /health');
  const health = await request('GET', '/health');
  assert(health.status === 200, 'GET /health retorna 200');
  assert(health.body.status === 'ok', 'GET /health retorna status:ok');

  // Test 2: GET / (documentación)
  console.log('\nTest 2: GET / (documentación)');
  const root = await request('GET', '/');
  assert(root.status === 200, 'GET / retorna 200');
  assert(Array.isArray(root.body.endpoints), 'GET / retorna array de endpoints');
  assert(root.body.endpoints.length >= 5, 'GET / tiene al menos 5 endpoints documentados');

  // Test 3: GET /presets
  console.log('\nTest 3: GET /presets');
  const presets = await request('GET', '/presets');
  assert(presets.status === 200, 'GET /presets retorna 200');
  assert(Array.isArray(presets.body.presets), 'GET /presets retorna array');
  assert(presets.body.presets.length >= 5, 'GET /presets tiene al menos 5 presets');
  assert(typeof presets.body.presets[0].cron === 'string', 'Cada preset tiene campo cron');
  assert(typeof presets.body.presets[0].description === 'string', 'Cada preset tiene descripción');

  // Test 4: POST /validate — válida
  console.log('\nTest 4: POST /validate (expresión válida)');
  const valid = await request('POST', '/validate', { expression: '*/5 * * * *' });
  assert(valid.status === 200, 'POST /validate retorna 200');
  assert(valid.body.valid === true, 'Expresión "*/5 * * * *" es válida');

  // Test 5: POST /validate — inválida
  console.log('\nTest 5: POST /validate (expresión inválida)');
  const invalid = await request('POST', '/validate', { expression: '99 99 99 99 99' });
  assert(invalid.status === 200, 'POST /validate retorna 200 para expresión inválida');
  assert(invalid.body.valid === false, 'Expresión "99 99 99 99 99" es inválida');

  // Test 6: POST /validate — sin body
  console.log('\nTest 6: POST /validate sin expression');
  const noBody = await request('POST', '/validate', {});
  assert(noBody.status === 400, 'POST /validate sin expression retorna 400');

  // Test 7: POST /explain
  console.log('\nTest 7: POST /explain');
  const explain = await request('POST', '/explain', {
    expression: '0 8 * * 1-5',
    timezone: 'UTC',
    next: 3,
  });
  assert(explain.status === 200, 'POST /explain retorna 200');
  assert(typeof explain.body.description === 'string', 'POST /explain retorna descripción');
  assert(Array.isArray(explain.body.next_runs), 'POST /explain retorna next_runs array');
  assert(explain.body.next_runs.length === 3, 'POST /explain retorna exactamente 3 ejecuciones');

  // Test 8: POST /next-runs
  console.log('\nTest 8: POST /next-runs');
  const nextRuns = await request('POST', '/next-runs', {
    expression: '0 * * * *',
    count: 5,
    timezone: 'UTC',
  });
  assert(nextRuns.status === 200, 'POST /next-runs retorna 200');
  assert(nextRuns.body.count === 5, 'POST /next-runs retorna 5 ejecuciones');
  assert(Array.isArray(nextRuns.body.next_runs), 'POST /next-runs retorna array');

  // Test 9: POST /generate
  console.log('\nTest 9: POST /generate');
  const gen = await request('POST', '/generate', {
    minute: '*/15',
    hour: '*',
    day: '*',
    month: '*',
    weekday: '*',
  });
  assert(gen.status === 200, 'POST /generate retorna 200');
  assert(gen.body.expression === '*/15 * * * *', 'POST /generate construye expresión correcta');
  assert(typeof gen.body.description === 'string', 'POST /generate retorna descripción');

  // Test 10: GET /unknown → 404
  console.log('\nTest 10: GET /ruta-desconocida → 404');
  const notFound = await request('GET', '/ruta-desconocida');
  assert(notFound.status === 404, 'Ruta desconocida retorna 404');

  // ─── Resumen ─────────────────────────────────────────────
  console.log(`\n${'─'.repeat(50)}`);
  console.log(`Resultados: ${PASS} ✅ pasados / ${FAIL} ❌ fallados`);
  if (ERRORS.length > 0) {
    console.error('Errores:', ERRORS);
    process.exit(1);
  } else {
    console.log('✅ Todos los tests pasaron');
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('Error fatal en tests:', err);
  process.exit(1);
});
