# cron-expression-builder

![CI](https://github.com/Quesillo27/cron-expression-builder/actions/workflows/ci.yml/badge.svg)
![Tests](https://img.shields.io/badge/tests-127%20passed-brightgreen)
![Node.js](https://img.shields.io/badge/node-%3E%3D18-brightgreen)
![Express](https://img.shields.io/badge/express-4.x-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Version](https://img.shields.io/badge/version-1.1.0-blue)

API REST que valida, explica y construye expresiones cron — respuestas en **espanol**, con preview de proximas ejecuciones. Ideal para usar con n8n, sistemas de automatizacion y CI/CD.

## Instalacion rapida

```bash
git clone https://github.com/Quesillo27/cron-expression-builder
cd cron-expression-builder
./setup.sh     # instala + tests
```

## Uso

```bash
npm start          # inicia en puerto 3456
npm run dev        # desarrollo con hot-reload
```

Con Docker:
```bash
docker build -t cron-builder .
docker run -p 3456:3456 cron-builder
```

## Ejemplo rapido

```bash
# Explicar una expresion
curl -X POST http://localhost:3456/explain \
  -H "Content-Type: application/json" \
  -d '{"expression": "0 8 * * 1-5", "timezone": "America/Mexico_City", "next": 3}'

# Respuesta:
# {
#   "expression": "0 8 * * 1-5",
#   "description": "A las 08:00, lunes a viernes",
#   "parts": { "minuto": "0", "hora": "8", ... },
#   "next_runs": ["2026-04-21T14:00:00.000Z", ...]
# }

# Comparar dos expresiones
curl -X POST http://localhost:3456/compare \
  -H "Content-Type: application/json" \
  -d '{"expression_a": "0 9 * * 1", "expression_b": "0 9 * * 5"}'

# Batch de expresiones
curl -X POST http://localhost:3456/batch/explain \
  -H "Content-Type: application/json" \
  -d '{"expressions": ["* * * * *", "0 8 * * 1-5", "0 0 1 * *"]}'
```

Ver mas ejemplos en `examples/curl-examples.sh`.

## API — Endpoints

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| `GET`  | `/health` | Estado, uptime, memoria, node version |
| `GET`  | `/` | Documentacion inline de la API |
| `GET`  | `/presets` | 22 presets comunes con categoria y descripcion en espanol |
| `GET`  | `/timezones` | Lista de timezones IANA validas |
| `POST` | `/validate` | Valida sintaxis + retorna description y parts |
| `POST` | `/explain` | Explica en espanol + proximas N ejecuciones (max 20) |
| `POST` | `/next-runs` | Proximas N ejecuciones (max 50) |
| `POST` | `/generate` | Construye expresion desde partes individuales |
| `POST` | `/compare` | Compara dos expresiones: fechas, diferencias, descripciones |
| `POST` | `/batch/explain` | Explica hasta 10 expresiones en una peticion |

### POST /explain — Body

```json
{
  "expression": "0 9 * * 1",
  "timezone": "America/Mexico_City",
  "next": 5
}
```

### POST /generate — Body

```json
{
  "minute": "*/15",
  "hour": "9-17",
  "day": "*",
  "month": "*",
  "weekday": "1-5",
  "timezone": "UTC"
}
```

### POST /compare — Body

```json
{
  "expression_a": "0 9 * * 1",
  "expression_b": "0 18 * * 5",
  "count": 5,
  "timezone": "America/Mexico_City"
}
```

### POST /batch/explain — Body

```json
{
  "expressions": ["* * * * *", "0 8 * * 1-5", "0 0 1 * *"],
  "timezone": "UTC"
}
```

### GET /presets — Query params

```
GET /presets?category=diario
GET /presets?search=medianoche
GET /presets?category=semanal&search=lunes
```

Categorias disponibles: `frecuente`, `horario`, `diario`, `semanal`, `mensual`, `especial`

## Variables de entorno

| Variable | Default | Descripcion |
|----------|---------|-------------|
| `PORT` | `3456` | Puerto del servidor |
| `NODE_ENV` | `development` | Entorno (`production`/`development`/`test`) |
| `DEFAULT_TZ` | `America/Mexico_City` | Timezone por defecto |
| `LOG_LEVEL` | `info` | Nivel de log (silent/error/warn/info/debug) |

## Tests

```bash
npm test              # 127 tests (Jest + supertest)
npm run test:coverage # con reporte de cobertura HTML
npm run test:smoke    # 26 smoke tests legacy
```

## Seguridad

- **helmet** — headers HTTP de seguridad (X-Content-Type-Options, X-Frame-Options, etc.)
- **rate limiting** — 100 peticiones por minuto por IP
- **validacion de timezone** — timezones invalidas retornan 400 (no 500)
- **validacion de tipos en timezone** — valores no string retornan 400 y no escalan a error interno
- **limite de payload** — `express.json({ limit: '50kb' })`
- **usuario no-root en Docker** — imagen de produccion corre como `appuser`

## Contribuir

PRs bienvenidos. Corre `npm test` antes de enviar — todos los tests deben pasar al 100%.

## Licencia

[MIT](LICENSE) — Quesillo27
