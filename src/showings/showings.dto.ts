import { Transform, Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsObject,
  IsString,
  Matches,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { Types } from 'mongoose';
import {
  OBJECT_ID_DESCRIPTION,
  OBJECT_ID_PATTERN,
  objectIdMessage,
} from '../common/object-id';
import { SeatDto } from '../halls/halls.dto';
import type { Booking } from './schemas/showing.schema';

export class CreateShowingDto {
  @ApiProperty({
    description: OBJECT_ID_DESCRIPTION,
    pattern: OBJECT_ID_PATTERN.source,
  })
  @IsString()
  @Matches(OBJECT_ID_PATTERN, { message: objectIdMessage('filmId') })
  filmId!: string;

  @ApiProperty({
    description: OBJECT_ID_DESCRIPTION,
    pattern: OBJECT_ID_PATTERN.source,
  })
  @IsString()
  @Matches(OBJECT_ID_PATTERN, { message: objectIdMessage('hallId') })
  hallId!: string;

  @ApiProperty({
    format: 'date-time',
    description:
      'ISO 8601 date-time in the future. Without an offset it is read as UTC',
    example: '2099-06-08T18:30:00Z',
  })
  @IsDateString({ strict: true, strictSeparator: true })
  @Matches(
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?$/,
    { message: 'startsAt must be an ISO 8601 date-time' },
  )
  startsAt!: string;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    example: 12500,
    description: 'Ticket price in kopecks',
  })
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  price!: number;
}

export class ShowingQueryDto {
  @ApiPropertyOptional({
    description: OBJECT_ID_DESCRIPTION,
    pattern: OBJECT_ID_PATTERN.source,
  })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsString()
  @Matches(OBJECT_ID_PATTERN, { message: objectIdMessage('filmId') })
  filmId?: string;

  @ApiPropertyOptional({
    format: 'date',
    description: 'Calendar day in UTC, YYYY-MM-DD',
  })
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsDateString(
    { strict: true },
    { message: 'date must be a valid YYYY-MM-DD day' },
  )
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date must use the YYYY-MM-DD format',
  })
  date?: string;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, default: 1 })
  @Transform(({ value }: { value: unknown }) => parsePageNumber(value))
  @IsInt()
  @Min(1)
  @Max(Number.MAX_SAFE_INTEGER)
  page = 1;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    default: 20,
  })
  @Transform(({ value }: { value: unknown }) => parsePageNumber(value))
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;

  @ApiPropertyOptional({ enum: ['asc', 'desc'], default: 'asc' })
  @IsIn(['asc', 'desc'])
  sort: 'asc' | 'desc' = 'asc';
}

function parsePageNumber(value: unknown): number {
  return typeof value === 'string' && /^\d+$/.test(value)
    ? Number(value)
    : Number.NaN;
}

export function seatKey({ row, seat }: SeatDto): string {
  return `${row}:${seat}`;
}

export class CreateBookingDto {
  @ApiProperty({ type: [SeatDto], minItems: 1 })
  @IsArray()
  @ArrayNotEmpty()
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => SeatDto)
  @ArrayUnique(
    (seat: unknown) => (seat instanceof SeatDto ? seatKey(seat) : seat),
    { message: 'seats must not contain the same row and seat twice' },
  )
  seats!: SeatDto[];
}

export class ShowingResponseDto {
  @ApiProperty({ description: OBJECT_ID_DESCRIPTION })
  id!: string;

  @ApiProperty({ description: OBJECT_ID_DESCRIPTION })
  filmId!: string;

  @ApiProperty({ description: OBJECT_ID_DESCRIPTION })
  hallId!: string;

  @ApiProperty({ format: 'date-time' })
  startsAt!: string;

  @ApiProperty({ type: 'integer', description: 'Ticket price in kopecks' })
  price!: number;

  static fromDocument(showing: {
    _id: Types.ObjectId;
    film: Types.ObjectId;
    hall: Types.ObjectId;
    startsAt: Date;
    price: number;
  }): ShowingResponseDto {
    const dto = new ShowingResponseDto();
    dto.id = showing._id.toString();
    dto.filmId = showing.film.toString();
    dto.hallId = showing.hall.toString();
    dto.startsAt = showing.startsAt.toISOString();
    dto.price = showing.price;
    return dto;
  }
}

/** Populated film and hall references. */
interface PopulatedShowing {
  _id: Types.ObjectId;
  film: { _id: Types.ObjectId; title: string };
  hall: { _id: Types.ObjectId; name: string };
  startsAt: Date;
  price: number;
}

export class ShowingDetailsDto extends ShowingResponseDto {
  @ApiProperty({ example: 'Dune' })
  filmTitle!: string;

  @ApiProperty({ example: 'Hall 1' })
  hallName!: string;

  static fromPopulated(showing: PopulatedShowing): ShowingDetailsDto {
    const dto = new ShowingDetailsDto();
    dto.id = showing._id.toString();
    dto.filmId = showing.film._id.toString();
    dto.filmTitle = showing.film.title;
    dto.hallId = showing.hall._id.toString();
    dto.hallName = showing.hall.name;
    dto.startsAt = showing.startsAt.toISOString();
    dto.price = showing.price;
    return dto;
  }
}

export class ShowingPageDto {
  @ApiProperty({ type: [ShowingDetailsDto] })
  items!: ShowingDetailsDto[];

  @ApiProperty({
    type: 'integer',
    description: 'Showings that match the filters',
  })
  total!: number;

  @ApiProperty({ type: 'integer' })
  page!: number;

  @ApiProperty({ type: 'integer' })
  limit!: number;
}

export class ShowingSeatDto extends SeatDto {
  @ApiProperty()
  isBooked!: boolean;
}

export class BookingResponseDto {
  @ApiProperty({ description: OBJECT_ID_DESCRIPTION })
  id!: string;

  @ApiProperty({ description: OBJECT_ID_DESCRIPTION })
  showingId!: string;

  @ApiProperty({ type: [SeatDto] })
  seats!: SeatDto[];

  @ApiProperty({ type: 'integer', description: 'Booking total in kopecks' })
  totalPrice!: number;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  static fromSubdocument(
    showingId: Types.ObjectId,
    booking: Booking,
  ): BookingResponseDto {
    const dto = new BookingResponseDto();
    dto.id = booking._id.toString();
    dto.showingId = showingId.toString();
    dto.seats = booking.seats.map(({ row, seat }) => ({ row, seat }));
    dto.totalPrice = booking.totalPrice;
    dto.createdAt = booking.createdAt.toISOString();
    return dto;
  }
}
