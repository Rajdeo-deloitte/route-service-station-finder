# AGENTS.md

## Purpose

This repository is a production-oriented route corridor service-station finder.
It must be reproducible from the specifications by any AI coding agent or
Copilot session without relying on undocumented assumptions.

## Source of truth

Read these files before changing code:

1. `specs/01-product-spec.md`
2. `specs/02-technical-spec.md`
3. `specs/03-acceptance-tests.md`
4. `specs/04-agent-build-guide.md`

The technical specification defines contracts and implementation details. The
acceptance tests define completion. If documents conflict, stop and ask for a
decision rather than inventing a resolution.

## Architecture boundaries

- `apps/web`: presentation and browser Google Maps/Places integration only.
  It must not query PostGIS or call Google Routes REST.
- `apps/api`: request validation, Google Routes orchestration, polyline
  decoding, spatial search, and API contracts.
- `infra/postgres`: schema, PostGIS index, constraints, and deterministic seed
  data.
- `specs`: requirements and acceptance criteria; keep them synchronized with
  intentional contract changes.

## Mandatory engineering rules

1. Use strict TypeScript. Do not use `any` in authored production code.
2. Keep controllers thin. Business rules belong in services.
3. Use parameterized SQL. Never interpolate request values into SQL.
4. Coordinates are WGS84/EPSG:4326. Distances use geography and meters.
5. The corridor defaults to 5,000 m and accepts only 500–20,000 m.
6. Never expose `GOOGLE_ROUTES_API_KEY` to browser code or logs.
7. Use separate server and browser keys with appropriate restrictions.
8. Keep `/api/v1` backward compatible. Version breaking changes.
9. Add tests for polyline, validation, error mapping, and spatial edge cases
   whenever route-search behavior changes.
10. Do not commit `.env`, secrets, generated output, dependency folders, or
    Docker volumes.
11. Do not make real Google API calls in automated tests.
12. Do not add authentication or persistence beyond the specified MVP.

## Required implementation behavior

- Route search is a single parameterized database statement; never iterate over
  stations in application code.
- Use `ST_DWithin` with geography for candidate filtering.
- Use `ST_Distance` for exact meters and `ST_LineLocatePoint` for route progress.
- Use `idx_station_location_gist`.
- Return at most 200 stations, ordered by progress then distance.
- Return generic upstream errors; never include secrets or internal details.
- Use `PlaceAutocompleteElement`, not legacy `google.maps.places.Autocomplete`.
- Keep manual coordinate entry and a clear no-key experience.

## Agent execution workflow

1. Inspect the relevant existing files and specifications.
2. Make the smallest coherent change that satisfies the requirement.
3. Add or update focused tests for behavior introduced or changed.
4. Run the smallest relevant tests, then build/lint as appropriate.
5. Run Docker Compose smoke checks for cross-service changes.
6. Update specifications for intentional contract or behavior changes.
7. Report assumptions, files changed, commands run, and any remaining risks.

## Definition of done

- `docker compose up --build` starts database, API, and web.
- `/api/v1/health` returns `200`.
- `/api/docs` renders.
- A clean database contains 7,200 deterministic stations.
- Route search validates inputs, safely maps Google failures, and returns
  correctly ordered spatial results.
- Browser place search and manual coordinate entry both work.
- API and web builds and tests pass.
- Secrets are absent from source, images, logs, and responses.
- Every item in `specs/03-acceptance-tests.md` passes.
