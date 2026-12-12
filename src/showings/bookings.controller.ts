import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiObjectIdParam, ParseObjectIdPipe } from '../common/object-id';
import { BookingResponseDto } from './showings.dto';
import { ShowingsService } from './showings.service';

@ApiTags('bookings')
@Controller('bookings')
export class BookingsController {
  constructor(private readonly showings: ShowingsService) {}

  @Get()
  @ApiOkResponse({
    type: [BookingResponseDto],
    description: 'All bookings collected from every showing',
  })
  list(): Promise<BookingResponseDto[]> {
    return this.showings.listBookings();
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiObjectIdParam()
  @ApiNoContentResponse({
    description: 'Booking cancelled and its seats released',
  })
  @ApiBadRequestResponse({ description: 'id is not a valid ObjectId' })
  @ApiNotFoundResponse({ description: 'No showing contains this booking' })
  cancel(@Param('id', ParseObjectIdPipe) id: string): Promise<void> {
    return this.showings.cancel(id);
  }
}
