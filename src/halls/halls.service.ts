import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { toObjectId } from '../common/object-id';
import { Showing } from '../showings/schemas/showing.schema';
import {
  CreateHallDto,
  HallResponseDto,
  HallWithSeatsDto,
  hallLayout,
} from './halls.dto';
import { Hall } from './schemas/hall.schema';

const DUPLICATE_KEY = 11000;

@Injectable()
export class HallsService {
  constructor(
    @InjectModel(Hall.name) private readonly halls: Model<Hall>,
    @InjectModel(Showing.name) private readonly showings: Model<Showing>,
  ) {}

  async create(input: CreateHallDto): Promise<HallResponseDto> {
    try {
      return HallResponseDto.fromDocument(await this.halls.create(input));
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException(`Hall name "${input.name}" already exists`);
      }
      throw error;
    }
  }

  async findAll(): Promise<HallResponseDto[]> {
    const halls = await this.halls.find().sort({ _id: 1 }).lean();
    return halls.map((hall) => HallResponseDto.fromDocument(hall));
  }

  /** Returns null when the hall does not exist. The id must already be a valid ObjectId. */
  async find(id: string): Promise<HallResponseDto | null> {
    const hall = await this.halls.findById(toObjectId(id)).lean();
    return hall ? HallResponseDto.fromDocument(hall) : null;
  }

  async findOneWithSeats(id: string): Promise<HallWithSeatsDto> {
    const hall = await this.find(id);
    if (!hall) {
      throw new NotFoundException(`Hall ${id} does not exist`);
    }
    return { ...hall, seats: hallLayout(hall) };
  }

  async remove(id: string): Promise<void> {
    const hallId = toObjectId(id);
    // MongoDB has no foreign keys, so dependent showings are checked by a query.
    if (await this.showings.exists({ hall: hallId })) {
      throw new ConflictException(`Showings reference hall ${id}`);
    }
    const { deletedCount } = await this.halls.deleteOne({ _id: hallId });
    if (deletedCount === 0) {
      throw new NotFoundException(`Hall ${id} does not exist`);
    }
  }
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === DUPLICATE_KEY
  );
}
