# DSCM MVP Backend

## Quick start (Docker)

```bash
docker compose up --build
```

The API will be available at `http://localhost:3000`.

## Validation with curl

```bash
curl http://localhost:3000/api/v1/health
```

```bash
curl -X POST http://localhost:3000/api/v1/batch \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: demo-key' \
  -d '{"scenario":"demo"}'
```

```bash
curl http://localhost:3000/api/v1/batch/<batchId>/result
```

```bash
curl http://localhost:3000/api/v1/metrics
```
