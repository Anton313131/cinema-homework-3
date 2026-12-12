import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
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
import { CreateFilmDto, FilmResponseDto, UpdateFilmDto } from './films.dto';
import { FilmsService } from './films.service';

@ApiTags('films')
@Controller('films')
export class FilmsController {
  constructor(private readonly films: FilmsService) {}

  @Post()
  @ApiCreatedResponse({ type: FilmResponseDto, description: 'Film created' })
  @ApiBadRequestResponse({
    description: 'A field is missing or has a wrong type',
  })
  create(@Body() input: CreateFilmDto): Promise<FilmResponseDto> {
    return this.films.create(input);
  }

  @Get()
  @ApiOkResponse({ type: [FilmResponseDto], description: 'All films' })
  findAll(): Promise<FilmResponseDto[]> {
    return this.films.findAll();
  }

  @Get(':id')
  @ApiObjectIdParam()
  @ApiOkResponse({ type: FilmResponseDto })
  @ApiBadRequestResponse({ description: 'id is not a valid ObjectId' })
  @ApiNotFoundResponse({ description: 'Film does not exist' })
  findOne(
    @Param('id', ParseObjectIdPipe) id: string,
  ): Promise<FilmResponseDto> {
    return this.films.findOne(id);
  }

  @Patch(':id')
  @ApiObjectIdParam()
  @ApiOkResponse({ type: FilmResponseDto, description: 'Updated film' })
  @ApiBadRequestResponse({
    description: 'id is not a valid ObjectId or a field has a wrong type',
  })
  @ApiNotFoundResponse({ description: 'Film does not exist' })
  update(
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() input: UpdateFilmDto,
  ): Promise<FilmResponseDto> {
    return this.films.update(id, input);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiObjectIdParam()
  @ApiNoContentResponse({ description: 'Film deleted' })
  @ApiBadRequestResponse({ description: 'id is not a valid ObjectId' })
  @ApiNotFoundResponse({ description: 'Film does not exist' })
  @ApiConflictResponse({
    description: 'At least one showing references this film',
  })
  remove(@Param('id', ParseObjectIdPipe) id: string): Promise<void> {
    return this.films.remove(id);
  }
}
