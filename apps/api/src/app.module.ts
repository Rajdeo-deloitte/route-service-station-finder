import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { RouteSearchModule } from './route-search/route-search.module';
import { StationsModule } from './stations/stations.module';
import { HealthController } from './common/health.controller';
@Module({imports:[ConfigModule.forRoot({isGlobal:true}),DatabaseModule,RouteSearchModule,StationsModule],controllers:[HealthController]})
export class AppModule {}
