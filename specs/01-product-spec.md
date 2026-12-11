# Product specification
## Goal
A no-login responsive web portal lets a motorist select start and destination coordinates and discover active automobile service stations within 5 km of either side of the drivable route.
## MVP journeys
1. User opens portal without authentication.
2. User searches for start/destination cities or places with Google Places, sees resolved addresses and coordinates, or enters coordinates directly.
3. System obtains a Google driving route, renders it, and returns corridor-matching stations.
4. Results show station identity, address, services, hours and perpendicular distance from route, ordered from start toward destination.
## Functional requirements
- FR-01 no authentication or profile storage.
- FR-02 Google Places search for India cities/locations, resolved WGS84 coordinates, manual coordinate fallback, and India sample shortcuts.
- FR-03 Google Routes API driving polyline.
- FR-04 PostGIS `ST_DWithin` search with configurable 5,000 m default.
- FR-05 active stations only; maximum 200 results.
- FR-06 route distance/duration and station count.
- FR-07 Material Design responsive UI and Google map rendering.
- FR-08 health endpoint and OpenAPI documentation.
## Non-functional requirements
- Stateless API; horizontal scaling friendly.
- Target API-owned processing p95 below 300 ms, excluding Google latency, at 100k stations with warmed DB and suitable infrastructure.
- No raw API keys in responses/logs. Parameterized SQL and DTO allow-list validation.
- Accessible labels, keyboard-operable form, 320 px minimum layout.
## Out of scope
Login, appointments, live technician availability, payments, turn-by-turn navigation, Redis cache and administration UI.
