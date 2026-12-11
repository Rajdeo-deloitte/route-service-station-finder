import { HttpService } from '@nestjs/axios';
import { BadGatewayException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { CoordinateDto } from './route-search.dto';
interface GoogleRouteResponse { routes?:Array<{distanceMeters:number;duration:string;polyline:{encodedPolyline:string}}> }
@Injectable() export class GoogleRoutesService {
 private readonly logger=new Logger(GoogleRoutesService.name);
 constructor(private readonly http:HttpService) {}
 async computeRoute(origin:CoordinateDto,destination:CoordinateDto):Promise<{distanceMeters:number;duration:string;encodedPolyline:string}> {
  const key=process.env.GOOGLE_ROUTES_API_KEY;
  if(!key) throw new ServiceUnavailableException('GOOGLE_ROUTES_API_KEY is not configured');
  try {
   const response=await firstValueFrom(this.http.post<GoogleRouteResponse>('https://routes.googleapis.com/directions/v2:computeRoutes',{
    origin:{location:{latLng:origin}},destination:{location:{latLng:destination}},travelMode:'DRIVE',routingPreference:'TRAFFIC_UNAWARE',computeAlternativeRoutes:false,languageCode:'en-IN',units:'METRIC'
   },{headers:{'Content-Type':'application/json','X-Goog-Api-Key':key,'X-Goog-FieldMask':'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline'},timeout:8000}));
   const route=response.data.routes?.[0]; if(!route) throw new BadGatewayException('Google returned no route');
   return {distanceMeters:route.distanceMeters,duration:route.duration,encodedPolyline:route.polyline.encodedPolyline};
  } catch(error) {
   if(error instanceof BadGatewayException) throw error;
   const status=error instanceof Error ? error.message : 'unknown error';
   this.logger.error(`Google Routes request failed: ${status}`);
   throw new BadGatewayException('Unable to compute route');
  }
 }
}
