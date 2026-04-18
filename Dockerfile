# ── Stage 1: dependencias ────────────────────────────────────────
FROM node:20-alpine AS deps

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# ── Stage 2: produccion ──────────────────────────────────────────
FROM node:20-alpine AS production

WORKDIR /app

# Metadatos
LABEL org.opencontainers.image.title="cron-expression-builder" \
      org.opencontainers.image.version="1.1.0" \
      org.opencontainers.image.description="API REST para validar y explicar expresiones cron en español" \
      org.opencontainers.image.source="https://github.com/Quesillo27/cron-expression-builder"

# Usuario no-root por seguridad
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=deps /app/node_modules ./node_modules
COPY --chown=appuser:appgroup . .

# Eliminar archivos no necesarios en producción
RUN rm -rf tests/ .github/ .gitignore .nvmrc

USER appuser

EXPOSE 3456

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3456/health || exit 1

CMD ["node", "server.js"]
