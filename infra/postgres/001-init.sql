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
('KOL-001','Kolkata Auto Care','Salt Lake','Kolkata','West Bengal','+91-33-40000001',ARRAY['General Service','Tyres'], '08:00-20:00',22.5867,88.4171),
-- Andhra Pradesh
('VJA-001','Vijayawada Auto Care','Benz Circle','Vijayawada','Andhra Pradesh','+91-866-4000001',ARRAY['General Service','Tyres','EV Charging'],'08:00-21:00',16.5062,80.6480),
('VSP-001','Visakhapatnam Service Hub','Madhurawada','Visakhapatnam','Andhra Pradesh','+91-891-4000001',ARRAY['General Service','Body Shop'],'08:00-20:00',17.6868,83.2185),

-- Arunachal Pradesh
('ITA-001','Itanagar Auto Point','Naharlagun','Itanagar','Arunachal Pradesh','+91-360-4000001',ARRAY['General Service','Emergency'],'08:00-19:00',27.0844,93.6053),

-- Assam
('GHY-001','Guwahati Auto Hub','Khanapara','Guwahati','Assam','+91-361-4000001',ARRAY['General Service','Tyres','Emergency'],'24x7',26.1445,91.7362),

-- Bihar
('PAT-001','Patna Service Centre','Bailey Road','Patna','Bihar','+91-612-4000001',ARRAY['General Service','Body Shop'],'08:00-20:00',25.5941,85.1376),

-- Chhattisgarh
('RPR-001','Raipur Auto Care','GE Road','Raipur','Chhattisgarh','+91-771-4000001',ARRAY['General Service','EV Charging'],'08:00-21:00',21.2514,81.6296),

-- Goa
('GOA-001','Goa Coastal Service','Porvorim','Panaji','Goa','+91-832-4000001',ARRAY['General Service','Tyres'],'08:00-20:00',15.4909,73.8278),

-- Haryana
('GGN-001','Gurugram Auto Hub','Sector 29','Gurugram','Haryana','+91-124-4000001',ARRAY['General Service','Body Shop','EV Charging'],'08:00-22:00',28.4595,77.0266),

-- Himachal Pradesh
('SML-001','Shimla Service Point','Mall Road','Shimla','Himachal Pradesh','+91-177-4000001',ARRAY['General Service','Emergency'],'08:00-19:00',31.1048,77.1734),

-- Jharkhand
('RNC-001','Ranchi Auto Assist','Harmu Road','Ranchi','Jharkhand','+91-651-4000001',ARRAY['General Service','Tyres'],'08:00-20:00',23.3441,85.3096),

-- Kerala
('COK-001','Kochi Auto Service','Edappally','Kochi','Kerala','+91-484-4000001',ARRAY['General Service','Body Shop','EV Charging'],'08:00-21:00',9.9312,76.2673),

-- Madhya Pradesh
('BPL-001','Bhopal Auto Care','MP Nagar','Bhopal','Madhya Pradesh','+91-755-4000001',ARRAY['General Service','Tyres'],'08:00-21:00',23.2599,77.4126),

-- Odisha
('BBS-001','Bhubaneswar Service Hub','Patia','Bhubaneswar','Odisha','+91-674-4000001',ARRAY['General Service','Emergency'],'24x7',20.2961,85.8245),

-- Punjab
('LDH-001','Ludhiana Auto Care','Ferozepur Road','Ludhiana','Punjab','+91-161-4000001',ARRAY['General Service','Body Shop'],'08:00-20:00',30.9009,75.8573),

-- Sikkim
('GTK-001','Gangtok Service Point','MG Marg','Gangtok','Sikkim','+91-3592-400001',ARRAY['General Service','Emergency'],'08:00-19:00',27.3389,88.6065),

-- Tamil Nadu
('CBE-001','Coimbatore Auto Hub','Avinashi Road','Coimbatore','Tamil Nadu','+91-422-4000001',ARRAY['General Service','EV Charging'],'08:00-21:00',11.0168,76.9558),

-- Telangana
('WGL-001','Warangal Auto Care','Hanamkonda','Warangal','Telangana','+91-870-4000001',ARRAY['General Service','Tyres'],'08:00-20:00',17.9784,79.5941),

-- Tripura
('AGT-001','Agartala Auto Service','Central Road','Agartala','Tripura','+91-381-4000001',ARRAY['General Service','Emergency'],'08:00-19:00',23.8315,91.2868),

-- Uttar Pradesh
('LKO-001','Lucknow Auto Hub','Gomti Nagar','Lucknow','Uttar Pradesh','+91-522-4000001',ARRAY['General Service','Body Shop','EV Charging'],'08:00-21:00',26.8467,80.9462),
('NOI-001','Noida Auto Care','Sector 62','Noida','Uttar Pradesh','+91-120-4000001',ARRAY['General Service','Tyres'],'08:00-22:00',28.6139,77.3910),

-- Uttarakhand
('DDN-001','Dehradun Auto Assist','Rajpur Road','Dehradun','Uttarakhand','+91-135-4000001',ARRAY['General Service','Emergency'],'08:00-20:00',30.3165,78.0322),

-- West Bengal
('SLG-001','Siliguri Auto Hub','Sevoke Road','Siliguri','West Bengal','+91-353-4000001',ARRAY['General Service','Tyres'],'08:00-20:00',26.7271,88.3953),

-- Union Territories

-- Chandigarh
('CHD-001','Chandigarh Auto Point','Sector 34','Chandigarh','Chandigarh','+91-172-4000001',ARRAY['General Service','Body Shop'],'08:00-21:00',30.7333,76.7794),

-- Delhi (additional)
('DEL-002','Delhi NCR Service Hub','Dwarka','New Delhi','Delhi','+91-11-40000002',ARRAY['General Service','EV Charging'],'08:00-22:00',28.5921,77.0460),

-- Jammu & Kashmir
('SXR-001','Srinagar Auto Care','Rajbagh','Srinagar','Jammu & Kashmir','+91-194-4000001',ARRAY['General Service','Emergency'],'08:00-19:00',34.0837,74.7973),

-- Ladakh
('LEH-001','Leh Highway Service','Leh Market','Leh','Ladakh','+91-1982-400001',ARRAY['Emergency','Towing'],'24x7',34.1526,77.5771),

-- Puducherry
('PDY-001','Puducherry Auto Hub','White Town','Puducherry','Puducherry','+91-413-4000001',ARRAY['General Service','Tyres'],'08:00-20:00',11.9416,79.8083),

-- Andaman & Nicobar Islands
('PTB-001','Port Blair Auto Care','Phoenix Bay','Port Blair','Andaman & Nicobar Islands','+91-3192-400001',ARRAY['General Service','Emergency'],'08:00-18:00',11.6234,92.7265),

-- Dadra & Nagar Haveli and Daman & Diu
('DAM-001','Daman Service Centre','Nani Daman','Daman','Dadra & Nagar Haveli and Daman & Diu','+91-260-4000001',ARRAY['General Service','Tyres'],'08:00-20:00',20.3974,72.8328),

-- Lakshadweep
('KVT-001','Kavaratti Auto Point','Kavaratti Island','Kavaratti','Lakshadweep','+91-4896-400001',ARRAY['Emergency'],'08:00-18:00',10.5667,72.6417)
;
ON CONFLICT (code) DO NOTHING;
