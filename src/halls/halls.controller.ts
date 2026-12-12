import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiObjectIdParam, ParseObjectIdPipe } from '../common/object-id';
import { CreateHallDto, HallResponseDto, HallWithSeatsDto } from './halls.dto';
import { HallsService } from './halls.service';

@ApiTags('halls')
@Controller('halls')
export class HallsController {
  constructor(private readonly halls: HallsService) {}

  @Post()
  @ApiCreatedResponse({ type: HallResponseDto, description: 'Hall created' })
  @ApiBadRequestResponse({
    description:
      'A field is missing, has a wrong type, or is not a positive integer',
  })
  @ApiConflictResponse({ description: 'A hall with this name already exists' })
  create(@Body() input: CreateHallDto): Promise<HallResponseDto> {
    return this.halls.create(input);
  }

  @Get()
  @ApiOkResponse({ type: [HallResponseDto], description: 'All halls' })
  findAll(): Promise<HallResponseDto[]> {
    return this.halls.findAll();
  }

  @Get(':id')
  @ApiObjectIdParam()
  @ApiOkResponse({
    type: HallWithSeatsDto,
    description: 'Hall with its seats computed from rows and seatsPerRow',
  })
  @ApiBadRequestResponse({ description: 'id is not a valid ObjectId' })
  @ApiNotFoundResponse({ description: 'Hall does not exist' })
  findOne(
    @Param('id', ParseObjectIdPipe) id: string,
  ): Promise<HallWithSeatsDto> {
    return this.halls.findOneWithSeats(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiObjectIdParam()
  @ApiNoContentResponse({ description: 'Hall deleted' })
  @ApiBadRequestResponse({ description: 'id is not a valid ObjectId' })
  @ApiNotFoundResponse({ description: 'Hall does not exist' })
  @ApiConflictResponse({
    description: 'At least one showing references this hall',
  })
  remove(@Param('id', ParseObjectIdPipe) id: string): Promise<void> {
    return this.halls.remove(id);
  }
}
