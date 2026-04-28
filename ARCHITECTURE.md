# Arquitectura — cron-expression-builder

## Estructura de archivos

```
cron-expression-builder/
├── server.js               # Punto de entrada: Express + middleware + rutas
├── src/
│   ├── config.js           # Configuracion centralizada (port, limites, defaults)
│   ├── logger.js           # Winston logger (silencioso en tests)
│   ├── cron-utils.js       # Logica pura de cron (sin HTTP): parsear, validar, comparar
│   └── routes.js           # Handlers de rutas Express
├── tests/
│   ├── api.test.js         # Tests de integración HTTP con supertest
│   ├── cron-utils.test.js  # Tests unitarios de funciones puras
│   └── smoke.test.js       # Smoke tests legacy (node:http, 26 tests)
├── examples/
│   ├── curl-examples.sh    # Ejemplos de uso con curl
│   └── responses/          # Respuestas JSON de ejemplo
├── Dockerfile              # Multi-stage, usuario no-root
├── .dockerignore
├── .github/
│   └── workflows/
│       └── ci.yml          # CI: tests + Docker build
├── package.json
├── CHANGELOG.md
└── ARCHITECTURE.md         # Este archivo
```

## Flujo de una petición

```
Cliente HTTP
    │
    ▼
server.js (Express)
    ├── helmet()            → Headers de seguridad
    ├── rateLimit()         → 100 req/min por IP
    ├── express.json()      → Parse body (max 50kb)
    └── router (routes.js)
            ├── resolveTimezone()   → Valida IANA timezone
            ├── resolveCount()      → Normaliza conteo (1-50)
            └── cron-utils.js
                    ├── validateExpression()  → cron-parser
                    ├── describeInSpanish()   → cronstrue/es
                    ├── getNextRuns()         → cron-parser.parseExpression()
                    └── compareExpressions()  → compara dos expresiones
```

## Modulos

### `src/config.js`
Fuente única de verdad para toda la configuracion:
- `port`, `nodeEnv`, `defaultTimezone`
- `rateLimitWindowMs`, `rateLimitMaxRequests`
- `maxNextCount` (50), `maxBatchSize` (10), `defaultNextCount` (5)

### `src/logger.js`
Winston logger con:
- Formato JSON en produccion
- Formato legible en desarrollo
- Completamente silencioso (`level: 'silent'`) en `NODE_ENV=test`

### `src/cron-utils.js`
Funciones puras sin efectos secundarios, fácilmente testeables:
- `validateExpression(expr)` → `{ valid, expression, error? }`
- `getNextRuns(expr, count, tz)` → `string[]` ISO 8601
- `describeInSpanish(expr)` → `string`
- `parseCronParts(expr)` → `{ minuto, hora, ... }`
- `compareExpressions(a, b, count, tz)` → objeto con comparacion
- `isValidTimezone(tz)` → `boolean`
- `listTimezones()` → `string[]` ordenadas
- `PRESETS` → array con 22 presets categorizados

### `src/routes.js`
Handlers HTTP puros: validan input, llaman a `cron-utils`, retornan JSON.
No contiene logica de negocio — toda la logica de cron esta en `cron-utils.js`.

## Endpoints

| Método | Ruta | Descripcion |
|--------|------|-------------|
| GET | / | Documentacion inline |
| GET | /health | Estado, uptime, memoria |
| GET | /presets | 22 presets categorizados (filtros: category, search) |
| GET | /timezones | Lista IANA (filtro: search) |
| POST | /validate | Valida sintaxis + retorna description y parts |
| POST | /explain | Explica + proximas N ejecuciones |
| POST | /next-runs | Solo proximas N ejecuciones (max 50) |
| POST | /generate | Construye expresion desde partes |
| POST | /compare | Compara dos expresiones |
| POST | /batch/explain | Explica hasta 10 expresiones en batch |

## Dependencias externas

| Paquete | Version | Proposito |
|---------|---------|-----------|
| express | ^4.18 | Framework HTTP |
| cron-parser | ^4.9 | Parsear y calcular fechas cron |
| cronstrue | ^2.50 | Describir cron en lenguaje natural (ES) |
| helmet | ^7.1 | Headers HTTP de seguridad |
| express-rate-limit | ^7.4 | Rate limiting por IP |
| winston | ^3.13 | Logger estructurado |

## Variables de entorno

| Variable | Default | Descripcion |
|----------|---------|-------------|
| `PORT` | `3456` | Puerto del servidor |
| `NODE_ENV` | `development` | Entorno (`production`/`development`/`test`) |
| `DEFAULT_TZ` | `America/Mexico_City` | Timezone por defecto |
| `LOG_LEVEL` | `info` | Nivel de log winston |

## Decisiones de diseño

1. **Modulo cron-utils separado de routes**: facilita testing unitario de logica pura sin levantar HTTP
2. **Timezone siempre validada**: evita errores 500 en produccion cuando un cliente pasa timezone invalida o con tipo incorrecto
3. **Rate limit deshabilitado en tests**: `skip: () => config.nodeEnv === 'test'` evita flakiness en tests
4. **Logger silencioso en tests**: `level: 'silent'` en `NODE_ENV=test` — output limpio en CI
5. **Batch con errores por item**: el endpoint `/batch/explain` nunca falla en conjunto — retorna resultados parciales con `ok: false` para los que fallan
6. **UTC añadido explicitamente**: `Intl.supportedValuesOf('timeZone')` no siempre incluye UTC
