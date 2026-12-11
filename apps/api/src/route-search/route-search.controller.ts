import { Body, Controller, Post } from '@nestjs/common'; import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SearchRouteDto } from './route-search.dto'; import { RouteSearchService } from './route-search.service';
@ApiTags('route-search') @Controller('route-search') export class RouteSearchController { constructor(private readonly service:RouteSearchService){} @Post() @ApiOperation({summary:'Find stations within the route corridor'}) search(@Body() dto:SearchRouteDto):Promise<object>{return this.service.search(dto);} }
