# cron-expression-builder

![Node.js](https://img.shields.io/badge/node-%3E%3D20-brightgreen) ![Express](https://img.shields.io/badge/express-4.x-blue) ![License](https://img.shields.io/badge/license-MIT-green)

API REST que valida, explica y construye expresiones cron — respuestas en **español**, con preview de próximas ejecuciones. Ideal para usar con n8n, sistemas de automatización y CI/CD.

## Instalación en 3 comandos

```bash
git clone https://github.com/Quesillo27/cron-expression-builder
cd cron-expression-builder
npm install
```

## Uso

```bash
npm start   # inicia el servicio en puerto 3456
```

Con Docker:
```bash
docker build -t cron-builder .
docker run -p 3456:3456 cron-builder
```

## Ejemplo

```bash
# Explicar una expresión cron
curl -X POST http://localhost:3456/explain \
  -H "Content-Type: application/json" \
  -d '{"expression": "0 8 * * 1-5", "timezone": "America/Mexico_City", "next": 3}'
# → {
#     "expression": "0 8 * * 1-5",
#     "description": "A las 08:00, lunes a viernes",
#     "parts": { "minuto": "0", "hora": "8", ... },
#     "next_runs": ["2026-04-14T14:00:00.000Z", ...]
#   }

# Validar expresión
curl -X POST http://localhost:3456/validate \
  -H "Content-Type: application/json" \
  -d '{"expression": "*/5 * * * *"}'
# → {"valid": true, "expression": "*/5 * * * *"}

# Ver presets comunes
curl http://localhost:3456/presets
```

## API — Endpoints disponibles

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET`  | `/health` | Health check |
| `GET`  | `/` | Documentación inline de la API |
| `GET`  | `/presets` | Lista de expresiones cron comunes con descripción en español |
| `POST` | `/validate` | Valida sintaxis de una expresión cron |
| `POST` | `/explain` | Explica la expresión en español + próximas ejecuciones |
| `POST` | `/next-runs` | Retorna próximas N ejecuciones (máx. 50) |
| `POST` | `/generate` | Construye expresión cron desde partes individuales |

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
  "weekday": "1-5"
}
```

## Variables de entorno

| Variable | Default | Descripción |
|----------|---------|-------------|
| `PORT`   | `3456`  | Puerto del servidor |

## Contribuir

PRs bienvenidos. Corre `npm test` antes de enviar.
