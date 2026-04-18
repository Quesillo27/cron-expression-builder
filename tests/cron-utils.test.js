'use strict';

process.env.NODE_ENV = 'test';

const {
  validateExpression,
  getNextRuns,
  describeInSpanish,
  parseCronParts,
  compareExpressions,
  formatDuration,
  listTimezones,
  isValidTimezone,
} = require('../src/cron-utils');

// ══════════════════════════════════════════════════════════════════
// validateExpression
// ══════════════════════════════════════════════════════════════════
describe('validateExpression', () => {
  it('retorna valid:true para expresión válida', () => {
    expect(validateExpression('*/5 * * * *').valid).toBe(true);
  });

  it('retorna valid:false para expresión con valor fuera de rango', () => {
    expect(validateExpression('99 99 99 99 99').valid).toBe(false);
  });

  it('retorna valid:false para string vacío', () => {
    expect(validateExpression('').valid).toBe(false);
  });

  it('retorna valid:false para null', () => {
    expect(validateExpression(null).valid).toBe(false);
  });

  it('retorna valid:false para undefined', () => {
    expect(validateExpression(undefined).valid).toBe(false);
  });

  it('retorna valid:false para número', () => {
    expect(validateExpression(42).valid).toBe(false);
  });

  it('expresión trim: maneja espacios extras', () => {
    expect(validateExpression('  * * * * *  ').valid).toBe(true);
  });

  it('incluye la expresión en la respuesta', () => {
    const result = validateExpression('*/5 * * * *');
    expect(result.expression).toBe('*/5 * * * *');
  });

  it('expresiones comunes son válidas', () => {
    const expressions = [
      '* * * * *', '0 8 * * 1-5', '0 0 1 * *',
      '*/15 * * * *', '0 9 * * 1', '0 0 * * 0',
    ];
    expressions.forEach(e => {
      expect(validateExpression(e).valid).toBe(true);
    });
  });
});

// ══════════════════════════════════════════════════════════════════
// getNextRuns
// ══════════════════════════════════════════════════════════════════
describe('getNextRuns', () => {
  it('retorna 5 ejecuciones por defecto', () => {
    const runs = getNextRuns('* * * * *');
    expect(runs.length).toBe(5);
  });

  it('respeta el parámetro count', () => {
    const runs = getNextRuns('* * * * *', 10);
    expect(runs.length).toBe(10);
  });

  it('todas las fechas son strings ISO 8601', () => {
    const runs = getNextRuns('*/5 * * * *', 3);
    runs.forEach(r => {
      expect(typeof r).toBe('string');
      expect(() => new Date(r)).not.toThrow();
    });
  });

  it('las fechas son en orden cronológico', () => {
    const runs = getNextRuns('*/5 * * * *', 5);
    for (let i = 1; i < runs.length; i++) {
      expect(new Date(runs[i]).getTime()).toBeGreaterThan(new Date(runs[i - 1]).getTime());
    }
  });

  it('las fechas son en el futuro', () => {
    const now = Date.now();
    const runs = getNextRuns('* * * * *', 3);
    runs.forEach(r => {
      expect(new Date(r).getTime()).toBeGreaterThan(now - 60000);
    });
  });

  it('lanza error para expresión inválida', () => {
    expect(() => getNextRuns('not-valid')).toThrow();
  });
});

// ══════════════════════════════════════════════════════════════════
// describeInSpanish
// ══════════════════════════════════════════════════════════════════
describe('describeInSpanish', () => {
  it('retorna string para expresión válida', () => {
    const desc = describeInSpanish('*/5 * * * *');
    expect(typeof desc).toBe('string');
    expect(desc.length).toBeGreaterThan(0);
  });

  it('descripción de "* * * * *" es significativa', () => {
    const desc = describeInSpanish('* * * * *');
    expect(desc.toLowerCase()).toContain('minuto');
  });

  it('lanza error para expresión inválida', () => {
    expect(() => describeInSpanish('99 99 99 99 99')).toThrow();
  });
});

// ══════════════════════════════════════════════════════════════════
// parseCronParts
// ══════════════════════════════════════════════════════════════════
describe('parseCronParts', () => {
  it('parsea las 5 partes correctamente', () => {
    const parts = parseCronParts('*/5 8 1 6 1');
    expect(parts.minuto).toBe('*/5');
    expect(parts.hora).toBe('8');
    expect(parts['día_del_mes']).toBe('1');
    expect(parts.mes).toBe('6');
    expect(parts['día_de_la_semana']).toBe('1');
  });

  it('maneja wildcards', () => {
    const parts = parseCronParts('* * * * *');
    expect(Object.values(parts).every(v => v === '*')).toBe(true);
  });

  it('ignora partes extras', () => {
    const parts = parseCronParts('* * * * * extra');
    expect(Object.keys(parts).length).toBe(5);
  });
});

// ══════════════════════════════════════════════════════════════════
// compareExpressions
// ══════════════════════════════════════════════════════════════════
describe('compareExpressions', () => {
  it('detecta expresiones idénticas', () => {
    const result = compareExpressions('* * * * *', '* * * * *');
    expect(result.are_identical).toBe(true);
  });

  it('detecta expresiones distintas', () => {
    const result = compareExpressions('*/5 * * * *', '*/10 * * * *');
    expect(result.are_identical).toBe(false);
  });

  it('retorna expression_a y expression_b', () => {
    const result = compareExpressions('* * * * *', '*/5 * * * *');
    expect(result).toHaveProperty('expression_a');
    expect(result).toHaveProperty('expression_b');
  });

  it('retorna comparison como array', () => {
    const result = compareExpressions('* * * * *', '*/5 * * * *', 5);
    expect(Array.isArray(result.comparison)).toBe(true);
  });

  it('lanza error si expression_a es inválida', () => {
    expect(() => compareExpressions('not-valid', '* * * * *')).toThrow();
  });

  it('lanza error si expression_b es inválida', () => {
    expect(() => compareExpressions('* * * * *', '99 99 99 99 99')).toThrow();
  });

  it('cada ítem de comparison tiene run_a, run_b y diff_seconds', () => {
    const result = compareExpressions('* * * * *', '*/2 * * * *', 3);
    result.comparison.forEach(item => {
      expect(item).toHaveProperty('run_a');
      expect(item).toHaveProperty('run_b');
      expect(item).toHaveProperty('diff_seconds');
    });
  });
});

// ══════════════════════════════════════════════════════════════════
// formatDuration
// ══════════════════════════════════════════════════════════════════
describe('formatDuration', () => {
  it('formatea menos de 1 segundo como ms', () => {
    expect(formatDuration(500)).toBe('500ms');
  });

  it('formatea 1 segundo', () => {
    expect(formatDuration(1000)).toBe('1s');
  });

  it('formatea minutos', () => {
    expect(formatDuration(60 * 1000)).toBe('1m 0s');
  });

  it('formatea horas', () => {
    expect(formatDuration(3600 * 1000)).toBe('1h 0m');
  });

  it('formatea días', () => {
    expect(formatDuration(86400 * 1000)).toBe('1d 0h');
  });
});

// ══════════════════════════════════════════════════════════════════
// isValidTimezone
// ══════════════════════════════════════════════════════════════════
describe('isValidTimezone', () => {
  it('UTC es válida', () => {
    expect(isValidTimezone('UTC')).toBe(true);
  });

  it('America/Mexico_City es válida', () => {
    expect(isValidTimezone('America/Mexico_City')).toBe(true);
  });

  it('timezone inventada es inválida', () => {
    expect(isValidTimezone('NoExiste/Timezone')).toBe(false);
  });

  it('string vacío es inválido', () => {
    expect(isValidTimezone('')).toBe(false);
  });

  it('null es inválido', () => {
    expect(isValidTimezone(null)).toBe(false);
  });
});

// ══════════════════════════════════════════════════════════════════
// listTimezones
// ══════════════════════════════════════════════════════════════════
describe('listTimezones', () => {
  it('retorna array de strings', () => {
    const tzs = listTimezones();
    expect(Array.isArray(tzs)).toBe(true);
    expect(tzs.length).toBeGreaterThan(10);
  });

  it('incluye UTC', () => {
    expect(listTimezones()).toContain('UTC');
  });

  it('está ordenado alfabéticamente', () => {
    const tzs = listTimezones();
    for (let i = 1; i < Math.min(tzs.length, 20); i++) {
      expect(tzs[i] >= tzs[i - 1]).toBe(true);
    }
  });
});
