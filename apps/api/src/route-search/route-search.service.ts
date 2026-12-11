import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { GoogleRoutesService } from './google-routes.service';
import { SearchRouteDto } from './route-search.dto';
import { decodePolyline } from './polyline';
interface StationRow {id:string;code:string;name:string;address:string;city:string;state:string;phone:string|null;services:string[];opening_hours:string|null;latitude:number;longitude:number;distance_from_route_meters:number;progress_fraction:number;}
@Injectable() export class RouteSearchService {
 constructor(private readonly google:GoogleRoutesService,private readonly db:DatabaseService) {}
 async search(dto:SearchRouteDto):Promise<object>{
  const route=await this.google.computeRoute(dto.origin,dto.destination); const points=decodePolyline(route.encodedPolyline);
  const geoJson=JSON.stringify({type:'LineString',coordinates:points.map(p=>[p.longitude,p.latitude])}); const corridor=dto.corridorMeters ?? Number(process.env.ROUTE_CORRIDOR_METERS ?? 5000);
  const sql=`WITH route AS (SELECT ST_SetSRID(ST_GeomFromGeoJSON($1),4326) AS geom), candidates AS (
   SELECT s.*, ST_Distance(s.location, r.geom::geography) AS distance_from_route_meters,
   ST_LineLocatePoint(r.geom, s.location::geometry) AS progress_fraction FROM service_stations s CROSS JOIN route r
   WHERE s.is_active=TRUE AND ST_DWithin(s.location,r.geom::geography,$2))
   SELECT id::text,code,name,address,city,state,phone,services,opening_hours,latitude,longitude,
   ROUND(distance_from_route_meters::numeric,0)::float8 AS distance_from_route_meters,progress_fraction FROM candidates ORDER BY progress_fraction,distance_from_route_meters LIMIT 200`;
  const {rows}=await this.db.query<StationRow>(sql,[geoJson,corridor]);
  return {route:{...route,pointCount:points.length},corridorMeters:corridor,count:rows.length,stations:rows};
 }
}
