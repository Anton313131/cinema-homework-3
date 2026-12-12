import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiObjectIdParam, ParseObjectIdPipe } from '../common/object-id';
import {
  BookingResponseDto,
  CreateBookingDto,
  CreateShowingDto,
  ShowingDetailsDto,
  ShowingPageDto,
  ShowingQueryDto,
  ShowingResponseDto,
  ShowingSeatDto,
} from './showings.dto';
import { ShowingsService } from './showings.service';

@ApiTags('showings')
@Controller('showings')
export class ShowingsController {
  constructor(private readonly showings: ShowingsService) {}

  @Post()
  @ApiCreatedResponse({
    type: ShowingResponseDto,
    description: 'Showing created with every hall seat free',
  })
  @ApiBadRequestResponse({
    description:
      'Invalid field, filmId or hallId is not a valid ObjectId, film or hall does not exist, or startsAt is in the past',
  })
  create(@Body() input: CreateShowingDto): Promise<ShowingResponseDto> {
    return this.showings.create(input);
  }

  @Get()
  @ApiOkResponse({
    type: ShowingPageDto,
    description: 'Page of matching showings ordered by start time, then id',
  })
  @ApiBadRequestResponse({
    description:
      'Invalid page, limit, date or sort, or filmId is not a valid ObjectId',
  })
  list(@Query() query: ShowingQueryDto): Promise<ShowingPageDto> {
    return this.showings.list(query);
  }

  @Get(':id')
  @ApiObjectIdParam()
  @ApiOkResponse({
    type: ShowingDetailsDto,
    description: 'Showing with film title and hall name',
  })
  @ApiBadRequestResponse({ description: 'id is not a valid ObjectId' })
  @ApiNotFoundResponse({ description: 'Showing does not exist' })
  get(@Param('id', ParseObjectIdPipe) id: string): Promise<ShowingDetailsDto> {
    return this.showings.get(id);
  }

  @Get(':id/seats')
  @ApiObjectIdParam()
  @ApiOkResponse({
    type: [ShowingSeatDto],
    description: 'Hall seats with booking status for this showing',
  })
  @ApiBadRequestResponse({ description: 'id is not a valid ObjectId' })
  @ApiNotFoundResponse({ description: 'Showing does not exist' })
  seats(@Param('id', ParseObjectIdPipe) id: string): Promise<ShowingSeatDto[]> {
    return this.showings.seats(id);
  }

  @Get(':id/bookings')
  @ApiObjectIdParam()
  @ApiOkResponse({
    type: [BookingResponseDto],
    description: 'Bookings of this showing',
  })
  @ApiBadRequestResponse({ description: 'id is not a valid ObjectId' })
  @ApiNotFoundResponse({ description: 'Showing does not exist' })
  bookings(
    @Param('id', ParseObjectIdPipe) id: string,
  ): Promise<BookingResponseDto[]> {
    return this.showings.bookingsFor(id);
  }

  @Post(':id/bookings')
  @ApiObjectIdParam()
  @ApiCreatedResponse({
    type: BookingResponseDto,
    description: 'Seats booked with a total in kopecks',
  })
  @ApiBadRequestResponse({
    description:
      'id is not a valid ObjectId, seats is empty or malformed, a seat repeats, or a seat is outside the hall',
  })
  @ApiNotFoundResponse({ description: 'Showing does not exist' })
  @ApiConflictResponse({
    description:
      'At least one requested seat is already booked. No seat is booked',
  })
  book(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() input: CreateBookingDto,
  ): Promise<BookingResponseDto> {
    return this.showings.book(id, input);
  }
}
