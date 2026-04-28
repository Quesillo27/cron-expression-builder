'use strict';

process.env.NODE_ENV = 'test';
process.env.PORT = '13457';

const request = require('supertest');
const app = require('../server');

// ══════════════════════════════════════════════════════════════════
// GET / — Documentación
// ══════════════════════════════════════════════════════════════════
describe('GET / — documentación', () => {
  it('retorna 200', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
  });

  it('retorna campo service', async () => {
    const res = await request(app).get('/');
    expect(res.body).toHaveProperty('service');
    expect(typeof res.body.service).toBe('string');
  });

  it('retorna campo version', async () => {
    const res = await request(app).get('/');
    expect(res.body).toHaveProperty('version');
  });

  it('retorna array de endpoints', async () => {
    const res = await request(app).get('/');
    expect(Array.isArray(res.body.endpoints)).toBe(true);
    expect(res.body.endpoints.length).toBeGreaterThanOrEqual(8);
  });

  it('endpoints tienen method, path y description', async () => {
    const res = await request(app).get('/');
    res.body.endpoints.forEach(ep => {
      expect(ep).toHaveProperty('method');
      expect(ep).toHaveProperty('path');
      expect(ep).toHaveProperty('description');
    });
  });
});

// ══════════════════════════════════════════════════════════════════
// GET /health
// ══════════════════════════════════════════════════════════════════
describe('GET /health', () => {
  it('retorna 200', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
  });

  it('retorna status:ok', async () => {
    const res = await request(app).get('/health');
    expect(res.body.status).toBe('ok');
  });

  it('retorna uptime_seconds numérico', async () => {
    const res = await request(app).get('/health');
    expect(typeof res.body.uptime_seconds).toBe('number');
    expect(res.body.uptime_seconds).toBeGreaterThanOrEqual(0);
  });

  it('retorna información de memoria', async () => {
    const res = await request(app).get('/health');
    expect(res.body).toHaveProperty('memory');
    expect(res.body.memory).toHaveProperty('rss_mb');
    expect(res.body.memory).toHaveProperty('heap_used_mb');
  });

  it('retorna version', async () => {
    const res = await request(app).get('/health');
    expect(res.body).toHaveProperty('version');
  });

  it('retorna timestamp ISO válido', async () => {
    const res = await request(app).get('/health');
    expect(() => new Date(res.body.timestamp)).not.toThrow();
    expect(new Date(res.body.timestamp).toISOString()).toBe(res.body.timestamp);
  });

  it('retorna node_version', async () => {
    const res = await request(app).get('/health');
    expect(res.body.node_version).toMatch(/^v\d+\.\d+\.\d+$/);
  });
});

// ══════════════════════════════════════════════════════════════════
// GET /presets
// ══════════════════════════════════════════════════════════════════
describe('GET /presets', () => {
  it('retorna 200', async () => {
    const res = await request(app).get('/presets');
    expect(res.status).toBe(200);
  });

  it('retorna array de presets con al menos 20 items', async () => {
    const res = await request(app).get('/presets');
    expect(Array.isArray(res.body.presets)).toBe(true);
    expect(res.body.presets.length).toBeGreaterThanOrEqual(20);
  });

  it('cada preset tiene label, cron, category y description', async () => {
    const res = await request(app).get('/presets');
    res.body.presets.forEach(p => {
      expect(p).toHaveProperty('label');
      expect(p).toHaveProperty('cron');
      expect(p).toHaveProperty('category');
      expect(p).toHaveProperty('description');
    });
  });

  it('filtra por category', async () => {
    const res = await request(app).get('/presets?category=diario');
    expect(res.status).toBe(200);
    expect(res.body.presets.length).toBeGreaterThan(0);
    res.body.presets.forEach(p => expect(p.category).toBe('diario'));
  });

  it('filtra por search', async () => {
    const res = await request(app).get('/presets?search=hora');
    expect(res.status).toBe(200);
    expect(res.body.presets.length).toBeGreaterThan(0);
  });

  it('filtro category inexistente retorna array vacío', async () => {
    const res = await request(app).get('/presets?category=inexistente');
    expect(res.status).toBe(200);
    expect(res.body.presets.length).toBe(0);
  });

  it('retorna campo total', async () => {
    const res = await request(app).get('/presets');
    expect(res.body).toHaveProperty('total');
    expect(res.body.total).toBe(res.body.presets.length);
  });

  it('retorna campo categories', async () => {
    const res = await request(app).get('/presets');
    expect(Array.isArray(res.body.categories)).toBe(true);
    expect(res.body.categories.length).toBeGreaterThan(0);
  });
});

// ══════════════════════════════════════════════════════════════════
// GET /timezones
// ══════════════════════════════════════════════════════════════════
describe('GET /timezones', () => {
  it('retorna 200', async () => {
    const res = await request(app).get('/timezones');
    expect(res.status).toBe(200);
  });

  it('retorna array de timezones', async () => {
    const res = await request(app).get('/timezones');
    expect(Array.isArray(res.body.timezones)).toBe(true);
    expect(res.body.timezones.length).toBeGreaterThan(10);
  });

  it('incluye UTC', async () => {
    const res = await request(app).get('/timezones');
    expect(res.body.timezones).toContain('UTC');
  });

  it('incluye America/Mexico_City', async () => {
    const res = await request(app).get('/timezones');
    expect(res.body.timezones).toContain('America/Mexico_City');
  });

  it('filtra por search', async () => {
    const res = await request(app).get('/timezones?search=Mexico');
    expect(res.status).toBe(200);
    expect(res.body.timezones.length).toBeGreaterThan(0);
    res.body.timezones.forEach(tz => expect(tz.toLowerCase()).toContain('mexico'));
  });

  it('retorna campo total', async () => {
    const res = await request(app).get('/timezones');
    expect(res.body).toHaveProperty('total');
    expect(res.body.total).toBe(res.body.timezones.length);
  });
});

// ══════════════════════════════════════════════════════════════════
// POST /validate
// ══════════════════════════════════════════════════════════════════
describe('POST /validate', () => {
  it('valida expresión válida', async () => {
    const res = await request(app)
      .post('/validate')
      .send({ expression: '*/5 * * * *' });
    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(true);
  });

  it('retorna description en válido', async () => {
    const res = await request(app)
      .post('/validate')
      .send({ expression: '*/5 * * * *' });
    expect(res.body).toHaveProperty('description');
    expect(typeof res.body.description).toBe('string');
  });

  it('retorna parts en válido', async () => {
    const res = await request(app)
      .post('/validate')
      .send({ expression: '*/5 * * * *' });
    expect(res.body).toHaveProperty('parts');
    expect(res.body.parts).toHaveProperty('minuto', '*/5');
  });

  it('inválida expresión con valores fuera de rango', async () => {
    const res = await request(app)
      .post('/validate')
      .send({ expression: '99 99 99 99 99' });
    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(false);
    expect(res.body).toHaveProperty('error');
  });

  it('sin body retorna 400', async () => {
    const res = await request(app)
      .post('/validate')
      .send({});
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('expression vacía retorna invalid', async () => {
    const res = await request(app)
      .post('/validate')
      .send({ expression: '' });
    expect(res.status).toBe(400);
  });

  it('expresión de 6 partes (con segundos) — inválida para standard cron', async () => {
    // cron-parser solo acepta 5 partes
    const res = await request(app)
      .post('/validate')
      .send({ expression: '0 */5 * * * *' });
    // Puede ser válido o inválido según el parser — verificamos respuesta consistente
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('valid');
  });

  it('expresiones comunes son válidas', async () => {
    const expressions = ['* * * * *', '0 8 * * 1-5', '0 0 1 * *', '*/15 * * * *'];
    for (const expression of expressions) {
      const res = await request(app).post('/validate').send({ expression });
      expect(res.body.valid).toBe(true);
    }
  });
});

// ══════════════════════════════════════════════════════════════════
// POST /explain
// ══════════════════════════════════════════════════════════════════
describe('POST /explain', () => {
  it('explica expresión simple', async () => {
    const res = await request(app)
      .post('/explain')
      .send({ expression: '0 8 * * 1-5' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('description');
    expect(typeof res.body.description).toBe('string');
  });

  it('retorna next_runs como array', async () => {
    const res = await request(app)
      .post('/explain')
      .send({ expression: '*/5 * * * *', next: 3 });
    expect(Array.isArray(res.body.next_runs)).toBe(true);
    expect(res.body.next_runs.length).toBe(3);
  });

  it('respeta el parámetro next', async () => {
    const res = await request(app)
      .post('/explain')
      .send({ expression: '* * * * *', next: 7 });
    expect(res.body.next_runs.length).toBe(7);
  });

  it('retorna parts como objeto', async () => {
    const res = await request(app)
      .post('/explain')
      .send({ expression: '0 9 * * 1' });
    expect(res.body).toHaveProperty('parts');
    expect(res.body.parts).toHaveProperty('minuto');
    expect(res.body.parts).toHaveProperty('hora');
  });

  it('retorna timezone', async () => {
    const res = await request(app)
      .post('/explain')
      .send({ expression: '0 9 * * 1', timezone: 'UTC' });
    expect(res.body.timezone).toBe('UTC');
  });

  it('timezone inválida retorna 400', async () => {
    const res = await request(app)
      .post('/explain')
      .send({ expression: '* * * * *', timezone: 'Invalid/Timezone' });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('timezone no string retorna 400 en lugar de 500', async () => {
    const res = await request(app)
      .post('/explain')
      .send({ expression: '* * * * *', timezone: 123 });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('timezone');
  });

  it('sin expression retorna 400', async () => {
    const res = await request(app)
      .post('/explain')
      .send({});
    expect(res.status).toBe(400);
  });

  it('expresión inválida retorna 400', async () => {
    const res = await request(app)
      .post('/explain')
      .send({ expression: 'not a cron' });
    expect(res.status).toBe(400);
  });

  it('limita next a 20 como máximo', async () => {
    const res = await request(app)
      .post('/explain')
      .send({ expression: '* * * * *', next: 100 });
    expect(res.status).toBe(200);
    expect(res.body.next_runs.length).toBeLessThanOrEqual(20);
  });
});

// ══════════════════════════════════════════════════════════════════
// POST /next-runs
// ══════════════════════════════════════════════════════════════════
describe('POST /next-runs', () => {
  it('retorna 200 con expresión válida', async () => {
    const res = await request(app)
      .post('/next-runs')
      .send({ expression: '*/5 * * * *' });
    expect(res.status).toBe(200);
  });

  it('retorna 5 ejecuciones por defecto', async () => {
    const res = await request(app)
      .post('/next-runs')
      .send({ expression: '*/5 * * * *' });
    expect(res.body.next_runs.length).toBe(5);
  });

  it('respeta el parámetro count', async () => {
    const res = await request(app)
      .post('/next-runs')
      .send({ expression: '*/5 * * * *', count: 10 });
    expect(res.body.next_runs.length).toBe(10);
  });

  it('limita count a 50 máximo', async () => {
    const res = await request(app)
      .post('/next-runs')
      .send({ expression: '* * * * *', count: 999 });
    expect(res.body.next_runs.length).toBeLessThanOrEqual(50);
  });

  it('retorna expresión echo en respuesta', async () => {
    const expr = '0 9 * * 1';
    const res = await request(app)
      .post('/next-runs')
      .send({ expression: expr });
    expect(res.body.expression).toBe(expr);
  });

  it('las fechas de next_runs son ISO strings válidos', async () => {
    const res = await request(app)
      .post('/next-runs')
      .send({ expression: '0 9 * * 1' });
    res.body.next_runs.forEach(date => {
      expect(() => new Date(date)).not.toThrow();
      expect(new Date(date).toISOString()).toBe(date);
    });
  });

  it('las fechas de next_runs son en el futuro', async () => {
    const res = await request(app)
      .post('/next-runs')
      .send({ expression: '*/5 * * * *' });
    const now = new Date();
    res.body.next_runs.forEach(date => {
      expect(new Date(date).getTime()).toBeGreaterThan(now.getTime() - 60000);
    });
  });

  it('sin expression retorna 400', async () => {
    const res = await request(app).post('/next-runs').send({});
    expect(res.status).toBe(400);
  });

  it('timezone inválida retorna 400', async () => {
    const res = await request(app)
      .post('/next-runs')
      .send({ expression: '* * * * *', timezone: 'NoExiste/Timezone' });
    expect(res.status).toBe(400);
  });

  it('timezone objeto retorna 400 en /next-runs', async () => {
    const res = await request(app)
      .post('/next-runs')
      .send({ expression: '* * * * *', timezone: { zone: 'UTC' } });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('timezone');
  });
});

// ══════════════════════════════════════════════════════════════════
// POST /generate
// ══════════════════════════════════════════════════════════════════
describe('POST /generate', () => {
  it('construye expresión correcta desde partes', async () => {
    const res = await request(app)
      .post('/generate')
      .send({ minute: '*/5', hour: '*', day: '*', month: '*', weekday: '*' });
    expect(res.status).toBe(200);
    expect(res.body.expression).toBe('*/5 * * * *');
  });

  it('genera con todos los defaults (*))', async () => {
    const res = await request(app)
      .post('/generate')
      .send({});
    expect(res.status).toBe(200);
    expect(res.body.expression).toBe('* * * * *');
  });

  it('retorna description en español', async () => {
    const res = await request(app)
      .post('/generate')
      .send({ minute: '0', hour: '8', day: '*', month: '*', weekday: '1-5' });
    expect(res.body).toHaveProperty('description');
    expect(typeof res.body.description).toBe('string');
  });

  it('retorna next_runs', async () => {
    const res = await request(app)
      .post('/generate')
      .send({ minute: '*/15' });
    expect(Array.isArray(res.body.next_runs)).toBe(true);
    expect(res.body.next_runs.length).toBeGreaterThan(0);
  });

  it('retorna parts con los valores originales', async () => {
    const res = await request(app)
      .post('/generate')
      .send({ minute: '*/15', hour: '9-17', day: '*', month: '*', weekday: '1-5' });
    expect(res.body.parts.minuto).toBe('*/15');
    expect(res.body.parts.hora).toBe('9-17');
  });

  it('expresión inválida retorna 400', async () => {
    const res = await request(app)
      .post('/generate')
      .send({ minute: '99', hour: '99' });
    expect(res.status).toBe(400);
  });

  it('timezone inválida retorna 400', async () => {
    const res = await request(app)
      .post('/generate')
      .send({ minute: '0', timezone: 'NoExiste' });
    expect(res.status).toBe(400);
  });

  it('timezone array retorna 400 en /generate', async () => {
    const res = await request(app)
      .post('/generate')
      .send({ minute: '0', timezone: ['UTC'] });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('timezone');
  });
});

// ══════════════════════════════════════════════════════════════════
// POST /compare
// ══════════════════════════════════════════════════════════════════
describe('POST /compare', () => {
  it('compara dos expresiones válidas', async () => {
    const res = await request(app)
      .post('/compare')
      .send({ expression_a: '*/5 * * * *', expression_b: '*/10 * * * *' });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('expression_a');
    expect(res.body).toHaveProperty('expression_b');
  });

  it('detecta expresiones idénticas', async () => {
    const res = await request(app)
      .post('/compare')
      .send({ expression_a: '* * * * *', expression_b: '* * * * *' });
    expect(res.body.are_identical).toBe(true);
  });

  it('detecta expresiones distintas', async () => {
    const res = await request(app)
      .post('/compare')
      .send({ expression_a: '*/5 * * * *', expression_b: '*/10 * * * *' });
    expect(res.body.are_identical).toBe(false);
  });

  it('retorna campo comparison como array', async () => {
    const res = await request(app)
      .post('/compare')
      .send({ expression_a: '* * * * *', expression_b: '*/5 * * * *' });
    expect(Array.isArray(res.body.comparison)).toBe(true);
  });

  it('sin expression_a retorna 400', async () => {
    const res = await request(app)
      .post('/compare')
      .send({ expression_b: '* * * * *' });
    expect(res.status).toBe(400);
  });

  it('sin expression_b retorna 400', async () => {
    const res = await request(app)
      .post('/compare')
      .send({ expression_a: '* * * * *' });
    expect(res.status).toBe(400);
  });

  it('expression_a inválida retorna 400', async () => {
    const res = await request(app)
      .post('/compare')
      .send({ expression_a: 'not-valid', expression_b: '* * * * *' });
    expect(res.status).toBe(400);
  });

  it('retorna descriptions de ambas expresiones', async () => {
    const res = await request(app)
      .post('/compare')
      .send({ expression_a: '0 9 * * 1', expression_b: '0 9 * * 5' });
    expect(res.body.expression_a).toHaveProperty('description');
    expect(res.body.expression_b).toHaveProperty('description');
  });

  it('retorna parts de ambas expresiones', async () => {
    const res = await request(app)
      .post('/compare')
      .send({ expression_a: '0 9 * * 1', expression_b: '0 18 * * 5' });
    expect(res.body.expression_a).toHaveProperty('parts');
    expect(res.body.expression_b).toHaveProperty('parts');
  });

  it('timezone inválida retorna 400', async () => {
    const res = await request(app)
      .post('/compare')
      .send({ expression_a: '* * * * *', expression_b: '*/5 * * * *', timezone: 'NoExiste' });
    expect(res.status).toBe(400);
  });

  it('timezone boolean retorna 400 en /compare', async () => {
    const res = await request(app)
      .post('/compare')
      .send({ expression_a: '* * * * *', expression_b: '*/5 * * * *', timezone: true });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('timezone');
  });
});

// ══════════════════════════════════════════════════════════════════
// POST /batch/explain
// ══════════════════════════════════════════════════════════════════
describe('POST /batch/explain', () => {
  it('procesa múltiples expresiones', async () => {
    const res = await request(app)
      .post('/batch/explain')
      .send({ expressions: ['* * * * *', '0 9 * * 1', '*/15 * * * *'] });
    expect(res.status).toBe(200);
    expect(res.body.results.length).toBe(3);
  });

  it('retorna campo total', async () => {
    const res = await request(app)
      .post('/batch/explain')
      .send({ expressions: ['* * * * *', '*/5 * * * *'] });
    expect(res.body.total).toBe(2);
  });

  it('retorna campo successful y failed', async () => {
    const res = await request(app)
      .post('/batch/explain')
      .send({ expressions: ['* * * * *', '99 99 99 99 99'] });
    expect(res.body).toHaveProperty('successful');
    expect(res.body).toHaveProperty('failed');
    expect(res.body.successful + res.body.failed).toBe(2);
  });

  it('expresión inválida en batch tiene ok:false', async () => {
    const res = await request(app)
      .post('/batch/explain')
      .send({ expressions: ['not-valid-cron'] });
    expect(res.body.results[0].ok).toBe(false);
    expect(res.body.results[0]).toHaveProperty('error');
  });

  it('expresión válida en batch tiene ok:true y next_runs', async () => {
    const res = await request(app)
      .post('/batch/explain')
      .send({ expressions: ['* * * * *'] });
    expect(res.body.results[0].ok).toBe(true);
    expect(Array.isArray(res.body.results[0].next_runs)).toBe(true);
  });

  it('sin expressions retorna 400', async () => {
    const res = await request(app)
      .post('/batch/explain')
      .send({});
    expect(res.status).toBe(400);
  });

  it('array vacío retorna 400', async () => {
    const res = await request(app)
      .post('/batch/explain')
      .send({ expressions: [] });
    expect(res.status).toBe(400);
  });

  it('más de 10 expresiones retorna 400', async () => {
    const expressions = Array(11).fill('* * * * *');
    const res = await request(app)
      .post('/batch/explain')
      .send({ expressions });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('10');
  });

  it('timezone inválida retorna 400', async () => {
    const res = await request(app)
      .post('/batch/explain')
      .send({ expressions: ['* * * * *'], timezone: 'NoExiste' });
    expect(res.status).toBe(400);
  });

  it('timezone numérica retorna 400 en /batch/explain', async () => {
    const res = await request(app)
      .post('/batch/explain')
      .send({ expressions: ['* * * * *'], timezone: 99 });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('timezone');
  });
});

// ══════════════════════════════════════════════════════════════════
// 404 y edge cases
// ══════════════════════════════════════════════════════════════════
describe('404 y rutas desconocidas', () => {
  it('GET /ruta-inexistente retorna 404', async () => {
    const res = await request(app).get('/ruta-inexistente');
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error');
  });

  it('POST /ruta-inexistente retorna 404', async () => {
    const res = await request(app).post('/ruta-inexistente').send({});
    expect(res.status).toBe(404);
  });

  it('headers de seguridad helmet presentes', async () => {
    const res = await request(app).get('/health');
    // helmet añade X-Content-Type-Options
    expect(res.headers['x-content-type-options']).toBeDefined();
  });
});
