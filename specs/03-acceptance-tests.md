# Acceptance tests

Each test is a required pass condition. Automated tests should assert observable
behavior; manual tests are allowed only where explicitly identified.

## Startup and health

- **AT-01**: On a clean Docker volume, `docker compose up --build` starts `db`,
  `api`, and `web`; all three services become healthy.
- **AT-02**: `GET /api/v1/health` returns `200` and
  `{"status":"ok","timestamp":"..."}` with a valid ISO-8601 timestamp.
- **AT-03**: `GET /api/docs` renders Swagger UI.
- **AT-04**: The web application loads at port 8080 and the API listens on port
  3000.

## Validation and errors

- **AT-05**: Missing origin or destination returns `400`.
- **AT-06**: Latitude outside `[-90,90]`, longitude outside `[-180,180]`,
  non-numeric coordinates, or non-finite values return `400`.
- **AT-07**: Corridor values below 500, above 20,000, fractional, or
  non-numeric return `400`.
- **AT-08**: Unknown top-level or nested fields return `400`.
- **AT-09**: An omitted corridor uses 5,000 meters.
- **AT-10**: Missing `GOOGLE_ROUTES_API_KEY` returns `503` and does not expose
  configuration details.
- **AT-11**: Google timeout, network failure, malformed response, and no-route
  responses return `502` without leaking keys or upstream response data.
- **AT-12**: Database failures return `500` without database URLs, SQL, stack
  traces, or credentials.

## Route and spatial behavior

- **AT-13**: The canonical polyline decodes to
  `(38.5,-120.2)`, `(40.7,-120.95)`, `(43.252,-126.453)`.
- **AT-14**: Empty, truncated, malformed, and out-of-bounds polylines are
  rejected safely.
- **AT-15**: Pune-to-Mumbai returns only active stations within the selected
  Google route corridor.
- **AT-16**: A deterministic station at exactly 5,000 m is included when the
  requested corridor is 5,000 m.
- **AT-17**: A deterministic station at 5,001 m is excluded at a 5,000 m
  corridor.
- **AT-18**: A station at 20,000 m is included only when the requested corridor
  is 20,000 m.
- **AT-19**: Results are ordered by nondecreasing `progress_fraction`; ties are
  ordered by nondecreasing distance.
- **AT-20**: A route with more than 200 matching stations returns exactly 200.
- **AT-21**: The route query executes as one parameterized statement and does
  not issue one query per station.
- **AT-22**: `EXPLAIN (ANALYZE, BUFFERS)` for a representative route over 100k
  synthetic rows shows `idx_station_location_gist` participation.
- **AT-23**: Coordinates remain EPSG:4326 and distance calculations use
  geography meters.

## Browser behavior

- **AT-24**: A place selected through `PlaceAutocompleteElement` populates the
  resolved address and coordinates.
- **AT-25**: A free-form location can be resolved through Geocoding when it
  is not selected from suggestions.
- **AT-26**: Manual coordinates submit successfully when no browser key is
  configured.
- **AT-27**: The route request contains origin, destination, and corridor in the
  documented shape.
- **AT-28**: The route polyline and station markers render when a valid,
  restricted browser key is configured.
- **AT-29**: A failed place selection displays a safe, actionable error.
- **AT-30**: The interface is operable at 320 px width with keyboard navigation
  and accessible labels.

## Security and delivery

- **AT-31**: The browser bundle does not contain `GOOGLE_ROUTES_API_KEY`.
- **AT-32**: The API image runs as a non-root user.
- **AT-33**: No `.env`, private key, credential, or generated dependency folder
  is committed.
- **AT-34**: Docker build and runtime logs contain no secret values.
- **AT-35**: The API and web Docker images build successfully from a clean
  checkout.
- **AT-36**: API unit tests, web build/type-check, and Docker Compose smoke
  tests pass without real Google API calls.
