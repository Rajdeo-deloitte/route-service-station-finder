import { Type } from 'class-transformer';
import { IsLatitude, IsLongitude, IsNumber, IsOptional, Max, Min, ValidateNested } from 'class-validator';
export class CoordinateDto { @IsLatitude() latitude!:number; @IsLongitude() longitude!:number; }
export class SearchRouteDto {
 @ValidateNested() @Type(()=>CoordinateDto) origin!:CoordinateDto;
 @ValidateNested() @Type(()=>CoordinateDto) destination!:CoordinateDto;
 @IsOptional() @IsNumber() @Min(500) @Max(20000) corridorMeters?:number;
}
