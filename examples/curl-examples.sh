#!/bin/bash
# Ejemplos de uso de cron-expression-builder con curl
# Inicia el servidor: npm start (puerto 3456)

BASE="http://localhost:3456"

echo "=== GET /health ==="
curl -s "$BASE/health" | python3 -m json.tool

echo ""
echo "=== GET /presets?category=diario ==="
curl -s "$BASE/presets?category=diario" | python3 -m json.tool

echo ""
echo "=== GET /timezones?search=Mexico ==="
curl -s "$BASE/timezones?search=Mexico" | python3 -m json.tool

echo ""
echo "=== POST /validate — válida ==="
curl -s -X POST "$BASE/validate" \
  -H "Content-Type: application/json" \
  -d '{"expression": "*/5 * * * *"}' | python3 -m json.tool

echo ""
echo "=== POST /validate — inválida ==="
curl -s -X POST "$BASE/validate" \
  -H "Content-Type: application/json" \
  -d '{"expression": "99 99 99 99 99"}' | python3 -m json.tool

echo ""
echo "=== POST /explain ==="
curl -s -X POST "$BASE/explain" \
  -H "Content-Type: application/json" \
  -d '{
    "expression": "0 8 * * 1-5",
    "timezone": "America/Mexico_City",
    "next": 3
  }' | python3 -m json.tool

echo ""
echo "=== POST /next-runs ==="
curl -s -X POST "$BASE/next-runs" \
  -H "Content-Type: application/json" \
  -d '{
    "expression": "0 9 * * 1",
    "count": 5,
    "timezone": "UTC"
  }' | python3 -m json.tool

echo ""
echo "=== POST /generate ==="
curl -s -X POST "$BASE/generate" \
  -H "Content-Type: application/json" \
  -d '{
    "minute": "*/15",
    "hour": "9-17",
    "day": "*",
    "month": "*",
    "weekday": "1-5",
    "timezone": "America/Mexico_City"
  }' | python3 -m json.tool

echo ""
echo "=== POST /compare ==="
curl -s -X POST "$BASE/compare" \
  -H "Content-Type: application/json" \
  -d '{
    "expression_a": "0 9 * * 1",
    "expression_b": "0 9 * * 5",
    "count": 3,
    "timezone": "America/Mexico_City"
  }' | python3 -m json.tool

echo ""
echo "=== POST /batch/explain ==="
curl -s -X POST "$BASE/batch/explain" \
  -H "Content-Type: application/json" \
  -d '{
    "expressions": [
      "* * * * *",
      "0 8 * * 1-5",
      "0 0 1 * *",
      "expresion-invalida"
    ],
    "timezone": "UTC"
  }' | python3 -m json.tool
