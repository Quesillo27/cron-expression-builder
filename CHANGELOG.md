# Changelog

Todos los cambios notables de este proyecto estan documentados aqui.
Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/).

## [Unreleased]

### Corregido
- **timezone con tipo invalido ya no causa 500** — si un cliente envia `timezone` como numero, objeto, array o booleano, la API ahora responde `400` con un error claro en `/explain`, `/next-runs`, `/generate`, `/compare` y `/batch/explain`

### Tests
- **127 tests** — se agregaron casos de integracion para tipos invalidos de `timezone` en todos los endpoints afectados

## [1.1.0] — 2026-04-18

### Agregado
- **Refactor modular** — codigo dividido en `src/` (config.js, logger.js, cron-utils.js, routes.js)
- **helmet** — headers de seguridad HTTP (X-Content-Type-Options, X-Frame-Options, etc.)
- **express-rate-limit** — limite de 100 req/min por IP (deshabilitado en tests)
- **winston logger** — logs estructurados con nivel configurable via `LOG_LEVEL`; silencioso en tests
- **Endpoint POST /compare** — compara dos expresiones cron: fechas lado a lado, diferencias en segundos, descripcion de cada una
- **Endpoint POST /batch/explain** — explica hasta 10 expresiones en una sola peticion, con errores por item
- **Endpoint GET /timezones** — lista timezones IANA disponibles con filtro `?search=`
- **Validacion de timezone** — todas las rutas que aceptan timezone ahora validan que sea una timezone IANA reconocida (retornan 400 si no)
- **Presets ampliados** — de 10 a 22 presets con campo `category` (frecuente/horario/diario/semanal/mensual/especial)
- **Filtros en GET /presets** — query params `?category=` y `?search=` para filtrar
- **GET /health expandido** — ahora incluye `uptime_seconds`, `memory` (rss/heap), `version`, `node_version`, `timestamp`
- **GET /validate ampliado** — retorna tambien `description` y `parts` cuando la expresion es valida
- **122 tests con Jest + supertest** (objetivo era 50+): cobertura de todos los endpoints, edge cases, validaciones, timezones
- **GitHub Actions CI** — tests en Node 18 y 20, smoke test del servidor, build y health check de imagen Docker
- **Dockerfile multi-stage** — separacion deps/produccion, usuario no-root, labels OCI, sin archivos de tests en imagen final

### Corregido
- **Timezone inválida ya no causa 500** — antes `cronParser.parseExpression` con timezone invalida lanzaba excepcion no capturada; ahora se valida antes de procesar
- **Error en batch incluye campo error** — antes podia retornar `{ok: false}` sin mensaje; ahora siempre incluye `error: string`
- **UTC siempre válida** — `Intl.supportedValuesOf('timeZone')` puede no incluir UTC en algunos entornos; ahora se agrega explicitamente
- **generate retorna error 400 correctamente** para expresiones invalidas (antes podia retornar 500 en casos borde)

### Mejorado
- `express.json({ limit: '50kb' })` para prevenir payloads excesivos
- `app.set('trust proxy', 1)` para rate limiting correcto tras proxy/Traefik
- README actualizado con badges CI, tabla de endpoints ampliada, ejemplos nuevos
- `.dockerignore` y `.gitignore` mejorados
- Engines acepta Node 18+ (antes era solo >=20)

## [1.0.0] — 2024-04-10

### Inicial
- API REST con 6 endpoints: GET /health, GET /, GET /presets, POST /validate, POST /explain, POST /next-runs, POST /generate
- Validacion y explicacion de cron en espanol con `cronstrue`
- Preview de proximas ejecuciones con `cron-parser`
- 10 presets comunes
- Dockerfile con HEALTHCHECK
- 26 smoke tests con node:http nativo
