-- Generates exactly 200 deterministic mock service stations for each of India's
-- 28 states and 8 union territories (7,200 records total).
-- Coordinates are distributed in an approximately 15-75 km radius around one
-- representative anchor city per state/UT. They are synthetic test data, not real stations.

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TEMP TABLE mock_region_anchors (
  region_code varchar(4) PRIMARY KEY,
  state_name varchar(100) NOT NULL,
  anchor_city varchar(80) NOT NULL,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL
) ON COMMIT DROP;

INSERT INTO mock_region_anchors(region_code,state_name,anchor_city,latitude,longitude) VALUES
('AP','Andhra Pradesh','Vijayawada',16.5062,80.6480),
('AR','Arunachal Pradesh','Itanagar',27.0844,93.6053),
('AS','Assam','Guwahati',26.1445,91.7362),
('BR','Bihar','Patna',25.5941,85.1376),
('CG','Chhattisgarh','Raipur',21.2514,81.6296),
('GA','Goa','Panaji',15.4909,73.8278),
('GJ','Gujarat','Ahmedabad',23.0225,72.5714),
('HR','Haryana','Gurugram',28.4595,77.0266),
('HP','Himachal Pradesh','Shimla',31.1048,77.1734),
('JH','Jharkhand','Ranchi',23.3441,85.3096),
('KA','Karnataka','Bengaluru',12.9716,77.5946),
('KL','Kerala','Kochi',9.9312,76.2673),
('MP','Madhya Pradesh','Bhopal',23.2599,77.4126),
('MH','Maharashtra','Pune',18.5204,73.8567),
('MN','Manipur','Imphal',24.8170,93.9368),
('ML','Meghalaya','Shillong',25.5788,91.8933),
('MZ','Mizoram','Aizawl',23.7271,92.7176),
('NL','Nagaland','Kohima',25.6751,94.1086),
('OD','Odisha','Bhubaneswar',20.2961,85.8245),
('PB','Punjab','Ludhiana',30.9009,75.8573),
('RJ','Rajasthan','Jaipur',26.9124,75.7873),
('SK','Sikkim','Gangtok',27.3389,88.6065),
('TN','Tamil Nadu','Chennai',13.0827,80.2707),
('TS','Telangana','Hyderabad',17.3850,78.4867),
('TR','Tripura','Agartala',23.8315,91.2868),
('UP','Uttar Pradesh','Lucknow',26.8467,80.9462),
('UK','Uttarakhand','Dehradun',30.3165,78.0322),
('WB','West Bengal','Kolkata',22.5726,88.3639),
('AN','Andaman & Nicobar Islands','Port Blair',11.6234,92.7265),
('CH','Chandigarh','Chandigarh',30.7333,76.7794),
('DN','Dadra & Nagar Haveli and Daman & Diu','Daman',20.3974,72.8328),
('DL','Delhi','New Delhi',28.6139,77.2090),
('JK','Jammu & Kashmir','Srinagar',34.0837,74.7973),
('LA','Ladakh','Leh',34.1526,77.5771),
('LD','Lakshadweep','Kavaratti',10.5667,72.6417),
('PY','Puducherry','Puducherry',11.9416,79.8083);

-- Deterministic distribution: each sequence number produces an angle and radius.
-- Longitude is corrected by latitude. LEAST limits very large longitude offsets.
WITH generated AS (
  SELECT
    a.*,
    n,
    radians(mod(n * 137.507764, 360.0)) AS angle_rad,
    15.0 + mod(n * 37, 61) AS radius_km
  FROM mock_region_anchors a
  CROSS JOIN generate_series(1, 200) AS n
), points AS (
  SELECT
    *,
    latitude + (radius_km / 111.32) * cos(angle_rad) AS mock_latitude,
    longitude + LEAST(2.0, radius_km / (111.32 * GREATEST(0.20, cos(radians(latitude))))) * sin(angle_rad) AS mock_longitude
  FROM generated
)
INSERT INTO service_stations
(code,name,address,city,state,phone,services,opening_hours,is_active,latitude,longitude)
SELECT
  'MOCK-' || region_code || '-' || lpad(n::text, 3, '0'),
  anchor_city || ' Mock Auto Care ' || lpad(n::text, 3, '0'),
  'Mock Highway Point ' || n || ', ' || anchor_city,
  anchor_city,
  state_name,
  '+91-90000-' || lpad((row_number() OVER (ORDER BY region_code,n))::text, 5, '0'),
  CASE mod(n, 6)
    WHEN 0 THEN ARRAY['General Service','Tyres','Emergency']
    WHEN 1 THEN ARRAY['General Service','Body Shop']
    WHEN 2 THEN ARRAY['General Service','EV Charging']
    WHEN 3 THEN ARRAY['Emergency','Towing']
    WHEN 4 THEN ARRAY['General Service','Tyres']
    ELSE ARRAY['General Service','Emergency','EV Charging']
  END,
  CASE WHEN mod(n, 10) = 0 THEN '24x7' ELSE '08:00-20:00' END,
  mod(n, 25) <> 0,
  round(mock_latitude::numeric, 6)::double precision,
  round(mock_longitude::numeric, 6)::double precision
FROM points
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  address = EXCLUDED.address,
  city = EXCLUDED.city,
  state = EXCLUDED.state,
  phone = EXCLUDED.phone,
  services = EXCLUDED.services,
  opening_hours = EXCLUDED.opening_hours,
  is_active = EXCLUDED.is_active,
  latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude,
  updated_at = now();

ANALYZE service_stations;

-- Validation: should return 36 rows, each with 200 mock records.
SELECT state, count(*) AS mock_station_count
FROM service_stations
WHERE code LIKE 'MOCK-%'
GROUP BY state
ORDER BY state;

-- Validation: should return 7,200.
SELECT count(*) AS total_mock_stations
FROM service_stations
WHERE code LIKE 'MOCK-%';
