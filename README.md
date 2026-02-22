# Astrix Console (UI)

## Run
From repo root:
```bash
docker compose up -d ui
```

UI: http://<your-ui-host>:3000

## Setup context
Run seed:
```bash
docker compose run --rm api python scripts/seed_dev.py
```
Paste the UUIDs into the Context panel.

## Pages
- `/` Workspace Overview
- `/execute` Execute repo-review
- `/chat` Chat console
- `/guided` One-screen real scenario workflow (RAG-only now)
- `/ops` Health/Queue/Config
- `/ingest` Connector config (ADO/repos/wiki scaffolding)
