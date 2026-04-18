#!/bin/bash
# Setup rápido para cron-expression-builder
set -e

echo "Instalando dependencias..."
npm install

echo "Ejecutando tests..."
npm test

echo ""
echo "Setup completo."
echo "  Iniciar servidor:    npm start"
echo "  Desarrollo:          npm run dev"
echo "  Puerto por defecto:  3456"
echo ""
echo "  Probar:"
echo "    curl http://localhost:3456/health"
echo "    curl http://localhost:3456/presets"
