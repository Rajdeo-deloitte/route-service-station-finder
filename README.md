# Route Service Station Finder
End-to-end reference project for finding automobile service stations within a 5 km corridor around a Google driving route.
## Included
- Material UI responsive public web portal
- NestJS API with validation, Swagger and Google Routes API v2
- PostgreSQL/PostGIS with GiST index and 15 India test stations
- Docker Compose one-command startup
- `AGENTS.md` plus self-contained product, technical, acceptance-test and
  agent build-guide specs
## Run
1. Copy `.env.example` to `.env` (already provided for convenience).
2. Add `GOOGLE_ROUTES_API_KEY` and `VITE_GOOGLE_MAPS_API_KEY`.
3. Enable **Routes API**, **Maps JavaScript API**, **Places API**, **Geocoding API**, and billing in the Google Cloud project.
4. Run: `docker compose up --build`
5. Open web: http://localhost:8080
6. Open Swagger: http://localhost:3000/api/docs

For a fresh implementation or a complete regeneration by an AI agent, read
[`AGENTS.md`](./AGENTS.md) and the four documents in [`specs/`](./specs/) in
numeric order. They define the architecture, exact API and database contracts,
reproducible seed data, build sequence, and acceptance criteria.

If your environment intercepts outbound HTTPS with a private CA, set
`NODE_EXTRA_CA_CERTS_HOST` in `.env` to the CA bundle path. The bundle is mounted
read-only into the API container and remains excluded from source control.
## Key restrictions
Use two keys. Restrict the browser key to your local/production referrers and Maps JavaScript, Places and Geocoding APIs. Restrict the server key to Routes API and known egress IPs. `VITE_*` values are visible in browser bundles by design.
## Useful commands
- Stop and remove data: `docker compose down -v`
- Follow logs: `docker compose logs -f`
- API test: `docker compose run --rm api npm test`
## Production notes
The MVP intentionally keeps state out of the API. For large B2C scale, place a CDN before the web tier, an API gateway/WAF before NestJS, add Redis route-result caching, use managed PostGIS with PgBouncer, and instrument Google quota, latency and error rates.
## API example
```bash
curl -X POST http://localhost:3000/api/v1/route-search \
  -H 'Content-Type: application/json' \
  -d '{"origin":{"latitude":18.5204,"longitude":73.8567},"destination":{"latitude":19.076,"longitude":72.8777},"corridorMeters":5000}'
```
