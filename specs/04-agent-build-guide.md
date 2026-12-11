# Agent build guide

Use this guide with the product, technical, and acceptance specifications to
generate the complete application in a fresh checkout. Treat the specifications
as requirements, not examples.

## Execution order

1. Read `AGENTS.md`, then all files in `specs/` in numeric order.
2. Create the repository structure and root package configuration.
3. Implement the PostgreSQL schema, spatial indexes, and deterministic seed.
4. Implement API DTOs, validation, Google client, polyline decoder, database
   service, route search, health, and station endpoints.
5. Implement the React application and Google Places/map integration.
6. Add Dockerfiles, Nginx configuration, Compose configuration, and environment
   template.
7. Add focused unit, integration, and contract tests.
8. Run builds, tests, and Docker smoke checks.
9. Reconcile implementation and specifications; document any approved deviation.

## Implementation checkpoints

### Checkpoint 1: database

- Create the PostGIS extension.
- Create `service_stations` with all constraints and a synchronized geography
  point.
- Create `idx_station_location_gist`.
- Seed exactly 7,200 deterministic records.
- Verify row counts, active counts, unique codes, valid coordinates, and
  non-null locations.

### Checkpoint 2: API

- Configure strict TypeScript and no `any` in authored production code.
- Add global validation with `whitelist` and `forbidNonWhitelisted`.
- Add a global API prefix and Swagger.
- Keep controllers thin; place orchestration and spatial logic in services.
- Add safe error mapping and a bounded Google request timeout.
- Verify that all SQL values are passed as parameters.

### Checkpoint 3: web

- Build the form and responsive layout.
- Create a single Google Maps loader promise.
- Use `PlaceAutocompleteElement`, never legacy `Autocomplete`.
- Keep coordinate entry usable without a browser key.
- Render route geometry and station markers only after a successful search.
- Use only public `VITE_*` configuration.

### Checkpoint 4: delivery

- Build the API and web with multi-stage Dockerfiles.
- Run the API as `node`.
- Configure health checks and service dependencies.
- Add a `.dockerignore` and `.gitignore`.
- Ensure a clean checkout can start with Compose and a local `.env`.

## Fresh-system setup

Prerequisites:

- Git
- Node.js 22 or newer
- npm 10 or newer
- Docker with Compose v2
- A Google Cloud project with billing enabled

Setup:

```bash
git clone <repository-url>
cd route-service-station-finder
cp .env.example .env
# Add separate restricted Google keys to .env.
docker compose up --build
```

Enable Routes API, Maps JavaScript API, Places API, and Geocoding API. Use
separate server and browser keys. Never commit `.env`.

## Verification commands

```bash
npm test
npm run lint
npm run build --workspace apps/api
npm run build --workspace apps/web
docker compose up --build
curl http://localhost:3000/api/v1/health
curl http://localhost:3000/api/docs
```

Run the route search example:

```bash
curl -X POST http://localhost:3000/api/v1/route-search \
  -H 'Content-Type: application/json' \
  -d '{
    "origin": {"latitude": 18.5204, "longitude": 73.8567},
    "destination": {"latitude": 19.076, "longitude": 72.8777},
    "corridorMeters": 5000
  }'
```

## Definition of done

The generated solution is complete only when every acceptance test passes,
including:

- Clean Compose startup and health checks.
- Exact API validation and error behavior.
- Correct polyline decoding and route ordering.
- Spatial index usage and corridor boundary behavior.
- Place selection and manual coordinate fallback.
- Secret separation and safe errors.
- Non-root API runtime and reproducible builds.

## Stop conditions

Stop and ask for a decision before choosing a different framework, changing a
public API contract, weakening validation, storing secrets in browser code,
adding authentication, or changing the database coordinate system.
