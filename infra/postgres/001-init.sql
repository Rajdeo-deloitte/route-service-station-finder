CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TABLE IF NOT EXISTS service_stations (
  id BIGSERIAL PRIMARY KEY,
  code VARCHAR(30) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  address TEXT NOT NULL,
  city VARCHAR(80) NOT NULL,
  state VARCHAR(80) NOT NULL,
  phone VARCHAR(30),
  services TEXT[] NOT NULL DEFAULT '{}',
  opening_hours VARCHAR(100),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  location geography(Point, 4326) GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography) STORED,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_station_location_gist ON service_stations USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_station_active ON service_stations(is_active) WHERE is_active = TRUE;
INSERT INTO service_stations (code,name,address,city,state,phone,services,opening_hours,latitude,longitude) VALUES
('PUN-001','Pune Central Auto Care','Shivajinagar','Pune','Maharashtra','+91-20-40000001',ARRAY['General Service','Tyres','Emergency'], '08:00-20:00',18.5314,73.8446),
('LON-001','Lonavala Highway Service','Old Mumbai-Pune Highway','Lonavala','Maharashtra','+91-2114-400001',ARRAY['General Service','Towing','Tyres'], '24x7',18.7546,73.4062),
('KHP-001','Khopoli Auto Assist','Near NH48','Khopoli','Maharashtra','+91-2192-400001',ARRAY['Emergency','Towing'], '24x7',18.7856,73.3459),
('NMM-001','Navi Mumbai Service Hub','CBD Belapur','Navi Mumbai','Maharashtra','+91-22-40000002',ARRAY['General Service','EV Charging'], '08:00-22:00',19.0330,73.0297),
('MUM-001','Mumbai Western Auto Care','Andheri East','Mumbai','Maharashtra','+91-22-40000003',ARRAY['General Service','Body Shop'], '08:00-20:00',19.1176,72.8780),
('BLR-001','Bengaluru South Service','Electronic City','Bengaluru','Karnataka','+91-80-40000001',ARRAY['General Service','EV Charging','Tyres'], '08:00-21:00',12.8456,77.6603),
('ANK-001','Anekal Auto Service','Anekal Main Road','Anekal','Karnataka','+91-80-40000002',ARRAY['General Service','Emergency'], '08:00-20:00',12.7100,77.6950),
('MYS-001','Mysuru Road Auto Care','Hebbal Industrial Area','Mysuru','Karnataka','+91-821-400001',ARRAY['General Service','Body Shop'], '08:00-20:00',12.3543,76.6067),
('DEL-001','Delhi South Auto Hub','Okhla','New Delhi','Delhi','+91-11-40000001',ARRAY['General Service','Tyres'], '08:00-21:00',28.5355,77.2732),
('JPR-001','Jaipur Highway Care','Ajmer Road','Jaipur','Rajasthan','+91-141-400001',ARRAY['General Service','Emergency','Towing'], '24x7',26.8637,75.6842),
('AMD-001','Ahmedabad Auto Point','SG Highway','Ahmedabad','Gujarat','+91-79-40000001',ARRAY['General Service','EV Charging'], '08:00-21:00',23.0730,72.5169),
('SUR-001','Surat Roadside Care','Palsana','Surat','Gujarat','+91-261-400001',ARRAY['Emergency','Towing','Tyres'], '24x7',21.0800,72.9800),
('CHE-001','Chennai Auto Service','Guindy','Chennai','Tamil Nadu','+91-44-40000001',ARRAY['General Service','Body Shop'], '08:00-21:00',13.0108,80.2121),
('HYD-001','Hyderabad Service Centre','Gachibowli','Hyderabad','Telangana','+91-40-40000001',ARRAY['General Service','EV Charging'], '08:00-21:00',17.4401,78.3489),
('KOL-001','Kolkata Auto Care','Salt Lake','Kolkata','West Bengal','+91-33-40000001',ARRAY['General Service','Tyres'], '08:00-20:00',22.5867,88.4171)
ON CONFLICT (code) DO NOTHING;
