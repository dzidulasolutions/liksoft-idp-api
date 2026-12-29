import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class ConfirmCategoryDto {
  @ApiProperty({
    example: 'birth_certificate',
    description: 'Code de catégorie',
  })
  @IsString()
  @Length(2, 40)
  category: string;
}
