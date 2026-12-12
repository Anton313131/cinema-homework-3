import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Max, Min } from 'class-validator';
import type { Types } from 'mongoose';
import { OBJECT_ID_DESCRIPTION } from '../common/object-id';
import type { Hall } from './schemas/hall.schema';

export class CreateHallDto {
  @ApiProperty({ example: 'Hall 1' })
  @IsString()
  name!: string;

  @ApiProperty({ type: 'integer', minimum: 1, example: 3 })
  @IsInt()
  @Min(1)
  @Max(1000)
  rows!: number;

  @ApiProperty({ type: 'integer', minimum: 1, example: 5 })
  @IsInt()
  @Min(1)
  @Max(1000)
  seatsPerRow!: number;
}

export class SeatDto {
  @ApiProperty({ type: 'integer', minimum: 1, example: 1 })
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  row!: number;

  @ApiProperty({ type: 'integer', minimum: 1, example: 2 })
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  seat!: number;
}

export class HallResponseDto extends CreateHallDto {
  @ApiProperty({ description: OBJECT_ID_DESCRIPTION })
  id!: string;

  static fromDocument(hall: Hall & { _id: Types.ObjectId }): HallResponseDto {
    const dto = new HallResponseDto();
    dto.id = hall._id.toString();
    dto.name = hall.name;
    dto.rows = hall.rows;
    dto.seatsPerRow = hall.seatsPerRow;
    return dto;
  }
}

export class HallWithSeatsDto extends HallResponseDto {
  @ApiProperty({ type: [SeatDto] })
  seats!: SeatDto[];
}

/** Expands rows × seatsPerRow into the list of seats, starting at row 1 seat 1. */
export function hallLayout({
  rows,
  seatsPerRow,
}: Pick<Hall, 'rows' | 'seatsPerRow'>): SeatDto[] {
  const seats: SeatDto[] = [];
  for (let row = 1; row <= rows; row++) {
    for (let seat = 1; seat <= seatsPerRow; seat++) {
      seats.push({ row, seat });
    }
  }
  return seats;
}
