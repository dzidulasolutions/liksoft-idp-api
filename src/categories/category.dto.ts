import { ApiProperty, OmitType, PartialType } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsString,
  Length,
  Matches,
} from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'residence_certificate' })
  @Matches(/^[a-z0-9_]{2,40}$/)
  code: string;

  @ApiProperty({ example: 'Certificat de résidence' })
  @IsString()
  @Length(2, 80)
  name: string;

  @ApiProperty({ example: ['certificat de résidence'] })
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @Length(2, 80, { each: true })
  strongKeywords: string[];

  @ApiProperty({ example: ['quartier', 'domicilié'] })
  @IsArray()
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @Length(2, 80, { each: true })
  weakKeywords: string[];
}

export class UpdateCategoryDto extends PartialType(
  OmitType(CreateCategoryDto, ['code'] as const),
) {}
