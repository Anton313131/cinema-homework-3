import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsInt, IsString, Max, Min } from 'class-validator';
import type { Types } from 'mongoose';
import { OBJECT_ID_DESCRIPTION } from '../common/object-id';
import type { Film } from './schemas/film.schema';

export class CreateFilmDto {
  @ApiProperty({ example: 'Dune' })
  @IsString()
  title!: string;

  @ApiProperty({ type: 'integer', minimum: 1, example: 155 })
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  durationMinutes!: number;

  @ApiProperty({ type: 'integer', example: 2021 })
  @IsInt()
  @Min(-2_147_483_648)
  @Max(2_147_483_647)
  releaseYear!: number;
}

export class UpdateFilmDto extends PartialType(CreateFilmDto, {
  skipNullProperties: false,
}) {}

export class FilmResponseDto extends CreateFilmDto {
  @ApiProperty({ description: OBJECT_ID_DESCRIPTION })
  id!: string;

  static fromDocument(film: Film & { _id: Types.ObjectId }): FilmResponseDto {
    const dto = new FilmResponseDto();
    dto.id = film._id.toString();
    dto.title = film.title;
    dto.durationMinutes = film.durationMinutes;
    dto.releaseYear = film.releaseYear;
    return dto;
  }
}
