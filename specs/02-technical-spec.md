# Technical specification

This document is the implementation contract. A new agent must implement every
section unless a later approved specification explicitly supersedes it.

## 1. Technology baseline

- Repository: npm workspaces with `apps/api`, `apps/web`, and `infra/postgres`.
- Web: React 19, TypeScript strict mode, Vite, Material UI 7.
- API: NestJS 11, TypeScript strict mode, `pg`, class-validator, Swagger, Helmet.
- Database: PostgreSQL 16 with PostGIS 3.4.
- Runtime: Docker Compose; Node 22 Alpine images.
- Browser integration: Google Maps JavaScript API, Places
  `PlaceAutocompleteElement`, and Geocoding API.
- Server integration: Google Routes API v2 `computeRoutes`.
- No authentication, user accounts, persistence of searches, Redis, or
  administration UI in the MVP.

## 2. Repository layout

```text
.
├── .env.example
├── AGENTS.md
├── docker-compose.yml
├── package.json
├── README.md
├── specs/
│   ├── 01-product-spec.md
│   ├── 02-technical-spec.md
│   ├── 03-acceptance-tests.md
│   └── 04-agent-build-guide.md
├── apps/
│   ├── api/
│   │   ├── Dockerfile
│   │   ├── package.json
│   │   ├── src/
│   │   └── test/
│   └── web/
│       ├── Dockerfile
│       ├── nginx.conf
│       ├── package.json
│       └── src/
└── infra/
    └── postgres/
        └── 001-init.sql
```

Do not place database credentials or Google keys in source files, images,
logs, responses, or committed `.env` files.

## 3. Configuration

| Variable | Required | Default | Purpose |
|---|---:|---|---|
| `POSTGRES_DB` | no | `service_finder` | Database name |
| `POSTGRES_USER` | no | `app_user` | Database owner |
| `POSTGRES_PASSWORD` | no | local development placeholder | Database password |
| `DATABASE_URL` | yes in container | Compose-generated URL | API PostgreSQL connection |
| `API_PORT` | no | `3000` | API listen port |
| `CORS_ORIGIN` | no | `http://localhost:8080` | Comma-separated allowed origins |
| `GOOGLE_ROUTES_API_KEY` | yes for route search | empty | Server-only Routes API key |
| `VITE_GOOGLE_MAPS_API_KEY` | yes for map/place UI | empty | Browser-restricted Maps key |
| `VITE_API_BASE_URL` | no | `http://localhost:3000/api/v1` | Browser API base URL |
| `ROUTE_CORRIDOR_METERS` | no | `5000` | Server default corridor |
| `ROUTE_CACHE_TTL_SECONDS` | no | `900` | Reserved configuration; caching is out of MVP scope |
| `NODE_EXTRA_CA_CERTS_HOST` | no | `/dev/null` | Optional host CA bundle |

The server and browser keys must be different in deployed environments. The
server key is restricted to Routes API and approved egress IPs. The browser key
is restricted to approved HTTP referrers and Maps JavaScript, Places, and
Geocoding APIs. `VITE_*` values are public by design.

## 4. API contract

All endpoints are under `/api/v1`.

### `GET /api/v1/health`

Response `200`:

```json
{
  "status": "ok",
  "timestamp": "2026-01-01T00:00:00.000Z"
}
```

The timestamp is an ISO-8601 UTC timestamp. Health does not require database or
Google connectivity.

### `POST /api/v1/route-search`

Request:

```json
{
  "origin": {
    "latitude": 18.5204,
    "longitude": 73.8567
  },
  "destination": {
    "latitude": 19.076,
    "longitude": 72.8777
  },
  "corridorMeters": 5000
}
```

Validation:

- `origin` and `destination` are required nested objects.
- Latitude is a finite number from `-90` through `90`.
- Longitude is a finite number from `-180` through `180`.
- `corridorMeters` is optional, finite, an integer, and from `500` through
  `20,000`.
- Unknown fields are rejected.
- Missing or malformed fields return `400` with a safe validation message.
- `corridorMeters` defaults to `ROUTE_CORRIDOR_METERS`, then `5000`.

Response `200`:

```json
{
  "route": {
    "distanceMeters": 148000,
    "duration": "10800s",
    "encodedPolyline": "...",
    "pointCount": 123
  },
  "corridorMeters": 5000,
  "count": 1,
  "stations": [
    {
      "id": "uuid",
      "code": "MOCK-MH-001",
      "name": "Pune Mock Auto Care 001",
      "address": "Mock Highway Point 1, Pune",
      "city": "Pune",
      "state": "Maharashtra",
      "phone": "+91-90000-00001",
      "services": ["General Service", "Tyres"],
      "opening_hours": "08:00-20:00",
      "latitude": 18.5,
      "longitude": 73.8,
      "distance_from_route_meters": 1234,
      "progress_fraction": 0.42
    }
  ]
}
```

Rules:

- `distance_from_route_meters` is rounded to the nearest whole meter.
- `progress_fraction` is a number from `0` through `1`.
- Stations are ordered by ascending `progress_fraction`, then ascending
  distance.
- At most 200 stations are returned.
- Only active stations are included.
- `pointCount` is the number of decoded polyline points.
- `encodedPolyline` is returned for browser map rendering.

### `GET /api/v1/stations`

Returns all active stations, ordered by state, city, and name:

```json
{
  "count": 0,
  "stations": []
}
```

Station objects omit route-derived fields.

### Error behavior

- Missing server key: `503` with a generic configuration message.
- Google timeout, network failure, malformed response, or API error: `502`.
- Google returns no route: `502`.
- Invalid polyline: `502`.
- Database failure: `500` without internal details.
- Error bodies must not contain API keys, request headers, upstream response
  bodies, stack traces, database URLs, or credentials.

## 5. Google Routes integration

Call:

```text
POST https://routes.googleapis.com/directions/v2:computeRoutes
X-Goog-Api-Key: <server key>
X-Goog-FieldMask: routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline
Content-Type: application/json
```

Request body:

```json
{
  "origin": {
    "location": {
      "latLng": {
        "latitude": 18.5204,
        "longitude": 73.8567
      }
    }
  },
  "destination": {
    "location": {
      "latLng": {
        "latitude": 19.076,
        "longitude": 72.8777
      }
    }
  },
  "travelMode": "DRIVE",
  "routingPreference": "TRAFFIC_UNAWARE",
  "computeAlternativeRoutes": false,
  "languageCode": "en-IN",
  "units": "METRIC"
}
```

Use an 8-second timeout. Read only the first route. Validate that
`distanceMeters` is a finite non-negative number, `duration` is a non-empty
string, and `polyline.encodedPolyline` is a non-empty valid encoded polyline.
Log only a safe failure category and status, never the key or request headers.

## 6. Polyline decoding

Implement Google encoded-polyline decoding at precision `1e-5`:

1. Iterate over ASCII characters.
2. Subtract 63 from each character.
3. Accumulate five-bit chunks until a chunk has bit 5 clear.
4. Decode signed integers using zigzag encoding.
5. Accumulate latitude and longitude deltas.
6. Divide each accumulated value by `100000`.
7. Reject truncated chunks, invalid characters, or coordinates outside WGS84
   bounds.
8. Reject an empty polyline or a polyline that produces fewer than two points.

The canonical test polyline `_p~iF~ps|U_ulLnnqC_mqNvxq`@` must decode to:

```text
38.5,-120.2
40.7,-120.95
43.252,-126.453
```

## 7. Spatial database contract

Create `service_stations` as follows:

```sql
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE service_stations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code varchar(40) NOT NULL UNIQUE,
  name varchar(160) NOT NULL,
  address varchar(240) NOT NULL,
  city varchar(100) NOT NULL,
  state varchar(100) NOT NULL,
  phone varchar(30),
  services text[] NOT NULL DEFAULT '{}',
  opening_hours varchar(100),
  is_active boolean NOT NULL DEFAULT true,
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  location geography(Point,4326) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
```

The SQL above contains a deliberate readable field declaration; implement
`address` with one `NOT NULL` constraint. Create a trigger or generated column
that synchronizes `location` from latitude/longitude on insert and update:

```sql
ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography
```

Create:

```sql
CREATE INDEX idx_station_location_gist
  ON service_stations USING gist (location);
```

Create a trigger that updates `location` before every insert or update of
`latitude` or `longitude`:

```sql
CREATE FUNCTION sync_station_location() RETURNS trigger AS $$
BEGIN
  NEW.location := ST_SetSRID(
    ST_MakePoint(NEW.longitude, NEW.latitude),
    4326
  )::geography;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER service_stations_sync_location
BEFORE INSERT OR UPDATE OF latitude, longitude
ON service_stations
FOR EACH ROW
EXECUTE FUNCTION sync_station_location();
```

The route query must use one parameterized SQL statement. It must not loop over
stations in application code. Build a single EPSG:4326 `LineString` from the
decoded points and execute:

```sql
WITH route AS (
  SELECT ST_SetSRID(ST_GeomFromGeoJSON($1), 4326) AS geom
), candidates AS (
  SELECT
    s.*,
    ST_Distance(s.location, r.geom::geography) AS distance_from_route_meters,
    ST_LineLocatePoint(r.geom, s.location::geometry) AS progress_fraction
  FROM service_stations s
  CROSS JOIN route r
  WHERE s.is_active = true
    AND ST_DWithin(s.location, r.geom::geography, $2)
)
SELECT
  id::text,
  code,
  name,
  address,
  city,
  state,
  phone,
  services,
  opening_hours,
  latitude,
  longitude,
  ROUND(distance_from_route_meters::numeric, 0)::float8
    AS distance_from_route_meters,
  progress_fraction
FROM candidates
ORDER BY progress_fraction, distance_from_route_meters
LIMIT 200;
```

`ST_DWithin` must use geography and meters. The route and station locations
remain WGS84/EPSG:4326.

## 8. Deterministic seed data

The initialization SQL must create the schema and populate exactly 7,200
synthetic stations:

- 36 India regions: 28 states and 8 union territories.
- 200 stations per region.
- Deterministic station codes `MOCK-<REGION>-<001..200>`.
- Coordinates distributed 15–75 km around a fixed anchor city.
- The longitude offset is corrected by cosine latitude.
- 24 of every 25 records are active (`n % 25 <> 0`).
- Services are assigned deterministically by `n % 6`.
- `opening_hours` is `24x7` for `n % 10 = 0`, otherwise `08:00-20:00`.
- Seed records are synthetic test data and must be clearly identified as mock
  data.
- Use `ON CONFLICT (code) DO UPDATE` so initialization is repeatable.
- Run `ANALYZE service_stations` after seeding.

Use these fixed region anchors:

| Code | State/UT | City | Latitude | Longitude |
|---|---|---|---:|---:|
| AP | Andhra Pradesh | Vijayawada | 16.5062 | 80.6480 |
| AR | Arunachal Pradesh | Itanagar | 27.0844 | 93.6053 |
| AS | Assam | Guwahati | 26.1445 | 91.7362 |
| BR | Bihar | Patna | 25.5941 | 85.1376 |
| CG | Chhattisgarh | Raipur | 21.2514 | 81.6296 |
| GA | Goa | Panaji | 15.4909 | 73.8278 |
| GJ | Gujarat | Ahmedabad | 23.0225 | 72.5714 |
| HR | Haryana | Gurugram | 28.4595 | 77.0266 |
| HP | Himachal Pradesh | Shimla | 31.1048 | 77.1734 |
| JH | Jharkhand | Ranchi | 23.3441 | 85.3096 |
| KA | Karnataka | Bengaluru | 12.9716 | 77.5946 |
| KL | Kerala | Kochi | 9.9312 | 76.2673 |
| MP | Madhya Pradesh | Bhopal | 23.2599 | 77.4126 |
| MH | Maharashtra | Pune | 18.5204 | 73.8567 |
| MN | Manipur | Imphal | 24.8170 | 93.9368 |
| ML | Meghalaya | Shillong | 25.5788 | 91.8933 |
| MZ | Mizoram | Aizawl | 23.7271 | 92.7176 |
| NL | Nagaland | Kohima | 25.6751 | 94.1086 |
| OD | Odisha | Bhubaneswar | 20.2961 | 85.8245 |
| PB | Punjab | Ludhiana | 30.9009 | 75.8573 |
| RJ | Rajasthan | Jaipur | 26.9124 | 75.7873 |
| SK | Sikkim | Gangtok | 27.3389 | 88.6065 |
| TN | Tamil Nadu | Chennai | 13.0827 | 80.2707 |
| TS | Telangana | Hyderabad | 17.3850 | 78.4867 |
| TR | Tripura | Agartala | 23.8315 | 91.2868 |
| UP | Uttar Pradesh | Lucknow | 26.8467 | 80.9462 |
| UK | Uttarakhand | Dehradun | 30.3165 | 78.0322 |
| WB | West Bengal | Kolkata | 22.5726 | 88.3639 |
| AN | Andaman & Nicobar Islands | Port Blair | 11.6234 | 92.7265 |
| CH | Chandigarh | Chandigarh | 30.7333 | 76.7794 |
| DN | Dadra & Nagar Haveli and Daman & Diu | Daman | 20.3974 | 72.8328 |
| DL | Delhi | New Delhi | 28.6139 | 77.2090 |
| JK | Jammu & Kashmir | Srinagar | 34.0837 | 74.7973 |
| LA | Ladakh | Leh | 34.1526 | 77.5771 |
| LD | Lakshadweep | Kavaratti | 10.5667 | 72.6417 |
| PY | Puducherry | Puducherry | 11.9416 | 79.8083 |

For each anchor and `n` from 1 through 200, use:

```text
angleRadians = radians(mod(n * 137.507764, 360))
radiusKm = 15 + mod(n * 37, 61)
latitude = anchorLatitude + (radiusKm / 111.32) * cos(angleRadians)
longitude = anchorLongitude
  + least(2.0, radiusKm / (111.32 * greatest(0.20, cos(radians(anchorLatitude)))))
  * sin(angleRadians)
```

Round generated latitude and longitude to six decimal places. Assign services:

| `n % 6` | Services |
|---:|---|
| 0 | `General Service`, `Tyres`, `Emergency` |
| 1 | `General Service`, `Body Shop` |
| 2 | `General Service`, `EV Charging` |
| 3 | `Emergency`, `Towing` |
| 4 | `General Service`, `Tyres` |
| 5 | `General Service`, `Emergency`, `EV Charging` |

The seed file must not depend on wall-clock randomness.

## 9. Web application

The SPA:

- Uses a responsive 320 px minimum layout.
- Provides two location fields, sample routes, coordinate entry, swap, submit,
  loading, error, route summary, map, and station cards.
- Uses `PlaceAutocompleteElement` for place search, restricted to India.
- Handles `gmp-select`, calls `fetchFields()` for
  `formattedAddress`, `location`, and `displayName`, and converts the selected
  location to WGS84 coordinates.
- Falls back to manual coordinates when Google Maps is unavailable.
- Uses the Geocoding API only for free-form text that is not selected from
  suggestions.
- Labels all inputs and keeps keyboard operation intact.
- Calls `POST /api/v1/route-search` with the resolved coordinates and corridor.
- Renders the encoded route and station markers with Google Maps.
- Never imports or references `GOOGLE_ROUTES_API_KEY`.
- Never calls Routes REST or PostGIS directly.

The browser key may be absent in local development. In that mode, coordinate
entry remains usable and the UI displays a clear warning.

## 10. Docker and startup

`docker compose up --build` must start:

- `db`: PostGIS 16-3.4, persistent named volume, health check.
- `api`: production build, non-root user, port 3000, health check.
- `web`: Nginx static build, port 8080.

The API waits for database health. The web waits for API health. The database
initialization runs only on an empty volume. A fresh startup must expose:

- Web at `http://localhost:8080`.
- API at `http://localhost:3000`.
- Swagger at `http://localhost:3000/api/docs`.
- Health at `http://localhost:3000/api/v1/health`.

Do not bake secrets into Docker images. Use build arguments only for public
`VITE_*` values.

## 11. Security and reliability

- Use parameterized SQL only.
- Validate and whitelist request fields.
- Apply Helmet and restricted CORS.
- Keep API stateless.
- Use a bounded HTTP timeout and explicit upstream error mapping.
- Set a database connection limit and connection timeout.
- Avoid exposing internal error details.
- Add gateway rate limiting in production, for example 30 searches per
  minute per device/IP.
- Add Redis caching only after MVP scale requirements justify it.
- Add observability for Google quota, upstream latency, database latency, and
  HTTP status rates before production scale.

## 12. Required test suite

API tests:

- Canonical and edge-case polyline decoding.
- Invalid/truncated polyline rejection.
- DTO validation for bounds, integer corridor, unknown fields, and missing
  nested values.
- Missing Google key returns 503.
- Google timeout/error/no-route returns 502.
- Route search response shape and station ordering.
- Spatial boundary inclusion/exclusion.
- Parameterized query and GiST index participation.

Web tests or component checks:

- Place selection populates address and coordinates.
- Manual coordinate fallback works without a browser key.
- Invalid or unavailable place resolution surfaces a safe error.
- Route submit sends the documented request.
- Responsive layout remains usable at 320 px.

The test suite must not make real Google API calls. Mock Google responses and
use deterministic database fixtures.
