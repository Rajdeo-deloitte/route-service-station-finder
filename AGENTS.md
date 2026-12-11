# AGENTS.md
## Mission
Maintain a production-oriented route corridor service-station finder. Preserve API contracts, spatial correctness, secure Google key handling, and Docker one-command startup.
## Architecture boundaries
- `apps/web`: presentation only. Never query PostGIS or call Google Routes REST directly.
- `apps/api`: validation, Google Routes API orchestration, polyline decoding, spatial query, API contracts.
- `infra/postgres`: schema, PostGIS indexes, deterministic India seed data.
## Mandatory engineering rules
1. TypeScript strict mode; no `any` in authored production code.
2. Controllers are thin; business rules belong in services; SQL remains parameterized.
3. Coordinates are WGS84/EPSG:4326. PostGIS distance operations use `geography` and meters.
4. The corridor default is 5,000 m; server validates 500-20,000 m.
5. Never expose `GOOGLE_ROUTES_API_KEY` to the browser. Browser and server keys must be separate and restricted.
6. Add tests for polyline, validation and spatial edge cases when changing route search logic.
7. Keep backward compatibility under `/api/v1`; version breaking changes.
8. Do not commit `.env`, secrets, generated output, or dependency folders.
## Definition of done
- `docker compose up --build` starts DB, API and web.
- `/api/v1/health` is healthy and `/api/docs` renders.
- Both sample routes return seeded stations when Google keys are configured.
- Inputs fail safely with 400; upstream Google failures return 502/503 without leaking secrets.
- Spatial query uses `idx_station_location_gist`; no per-station loop.
## Agent execution order
Read `specs/01-product-spec.md`, `02-technical-spec.md`, and `03-acceptance-tests.md`; make the smallest coherent change; run tests/build; update specs for contract changes; report assumptions and commands run.
