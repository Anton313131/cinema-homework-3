import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { toObjectId } from '../common/object-id';
import { Showing } from '../showings/schemas/showing.schema';
import { CreateFilmDto, FilmResponseDto, UpdateFilmDto } from './films.dto';
import { Film } from './schemas/film.schema';

@Injectable()
export class FilmsService {
  constructor(
    @InjectModel(Film.name) private readonly films: Model<Film>,
    @InjectModel(Showing.name) private readonly showings: Model<Showing>,
  ) {}

  async create(input: CreateFilmDto): Promise<FilmResponseDto> {
    const film = await this.films.create(input);
    return FilmResponseDto.fromDocument(film);
  }

  async findAll(): Promise<FilmResponseDto[]> {
    const films = await this.films.find().sort({ _id: 1 }).lean();
    return films.map((film) => FilmResponseDto.fromDocument(film));
  }

  /** Returns null when the film does not exist. The id must already be a valid ObjectId. */
  async find(id: string): Promise<FilmResponseDto | null> {
    const film = await this.films.findById(toObjectId(id)).lean();
    return film ? FilmResponseDto.fromDocument(film) : null;
  }

  async findOne(id: string): Promise<FilmResponseDto> {
    const film = await this.find(id);
    if (!film) {
      throw new NotFoundException(`Film ${id} does not exist`);
    }
    return film;
  }

  async update(id: string, input: UpdateFilmDto): Promise<FilmResponseDto> {
    const changes = Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== undefined),
    );
    const film = await this.films
      .findByIdAndUpdate(toObjectId(id), changes, {
        returnDocument: 'after',
        runValidators: true,
      })
      .lean();
    if (!film) {
      throw new NotFoundException(`Film ${id} does not exist`);
    }
    return FilmResponseDto.fromDocument(film);
  }

  async remove(id: string): Promise<void> {
    const filmId = toObjectId(id);
    // MongoDB has no foreign keys, so dependent showings are checked by a query.
    if (await this.showings.exists({ film: filmId })) {
      throw new ConflictException(`Showings reference film ${id}`);
    }
    const { deletedCount } = await this.films.deleteOne({ _id: filmId });
    if (deletedCount === 0) {
      throw new NotFoundException(`Film ${id} does not exist`);
    }
  }
}
