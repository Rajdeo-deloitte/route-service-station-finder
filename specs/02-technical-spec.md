# Technical specification
## Components
- React 19 + Vite + Material UI web SPA served by Nginx.
- NestJS 11 REST API with Swagger, validation, Helmet and CORS.
- PostgreSQL 16 + PostGIS 3.4 in Docker.
- Google Routes API v2 `computeRoutes`; Maps JavaScript API, `PlaceAutocompleteElement` and Geocoding API for browser-side location resolution and display.
## Contract
`POST /api/v1/route-search`
Request: `{origin:{latitude,longitude},destination:{latitude,longitude},corridorMeters?:5000}`.
Response: route metadata, corridor, count, and ordered station array.
## Spatial algorithm
1. Request encoded route polyline with a minimal Google field mask.
2. Decode at precision 1e-5 and form EPSG:4326 LineString.
3. Use GiST-assisted `ST_DWithin(station.location, route::geography, corridorMeters)`.
4. Calculate exact meters using `ST_Distance` and journey order using `ST_LineLocatePoint`.
5. Sort by line progress, then corridor distance; cap at 200.
This avoids constructing a large buffer polygon and gives index-supported candidate filtering.
## Security and operations
- Separate server and browser Google keys. Restrict server key by egress IP/API; browser key by HTTPS referrer/API.
- Use production secret management instead of `.env`: Azure Key Vault, AWS Secrets Manager or Google Secret Manager. Browser keys remain restricted to approved referrers and Maps/Places/Geocoding APIs.
- Add gateway rate limiting for public deployment, e.g. 30 searches/minute/device/IP with bot protection and quota alarms.
- Add Redis caching before internet scale. Cache a normalized coordinate/geohash pair and corridor for 10-15 minutes; do not cache arbitrary precision coordinates.
## Scale evolution
For high traffic: CDN for SPA, WAF/API Gateway, 3+ API replicas, managed PostgreSQL/PostGIS with read replicas, PgBouncer, Redis, OpenTelemetry, and budget/quota controls around Google calls.
