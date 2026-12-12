import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, QueryFilter, Types } from 'mongoose';
import { toObjectId } from '../common/object-id';
import { FilmsService } from '../films/films.service';
import { hallLayout } from '../halls/halls.dto';
import { HallsService } from '../halls/halls.service';
import { Booking, Showing } from './schemas/showing.schema';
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

const DAY_MS = 86_400_000;
const POPULATE_NAMES = [
  { path: 'film', select: 'title' },
  { path: 'hall', select: 'name' },
];
type PopulatedNames = {
  film: { _id: Types.ObjectId; title: string };
  hall: { _id: Types.ObjectId; name: string };
};

@Injectable()
export class ShowingsService {
  constructor(
    @InjectModel(Showing.name) private readonly showings: Model<Showing>,
    private readonly films: FilmsService,
    private readonly halls: HallsService,
  ) {}

  async create(input: CreateShowingDto): Promise<ShowingResponseDto> {
    if (!(await this.films.find(input.filmId))) {
      throw new BadRequestException(
        `Film ${input.filmId} (filmId) does not exist`,
      );
    }
    const hall = await this.halls.find(input.hallId);
    if (!hall) {
      throw new BadRequestException(
        `Hall ${input.hallId} (hallId) does not exist`,
      );
    }

    const timestamp = Date.parse(
      /(?:Z|[+-]\d{2}:?\d{2})$/.test(input.startsAt)
        ? input.startsAt
        : `${input.startsAt}Z`,
    );
    if (!Number.isFinite(timestamp) || timestamp <= Date.now()) {
      throw new BadRequestException(
        'startsAt must be a valid date-time in the future',
      );
    }

    // The seats of the hall are copied into the showing. Every seat starts free.
    const showing = await this.showings.create({
      film: toObjectId(input.filmId),
      hall: toObjectId(input.hallId),
      startsAt: new Date(timestamp),
      price: input.price,
      seats: hallLayout(hall).map((seat) => ({ ...seat, bookingId: null })),
      bookings: [],
    });
    return ShowingResponseDto.fromDocument(showing);
  }

  async list({
    filmId,
    date,
    page,
    limit,
    sort,
  }: ShowingQueryDto): Promise<ShowingPageDto> {
    const filter: QueryFilter<Showing> = {};
    if (filmId !== undefined) {
      filter.film = toObjectId(filmId);
    }
    if (date !== undefined) {
      const start = new Date(`${date}T00:00:00.000Z`);
      filter.startsAt = {
        $gte: start,
        $lt: new Date(start.getTime() + DAY_MS),
      };
    }

    // Filtering, sorting and paging all run in MongoDB.
    const [total, showings] = await Promise.all([
      this.showings.countDocuments(filter),
      this.showings
        .find(filter)
        .select({ seats: 0, bookings: 0 })
        .sort({ startsAt: sort === 'asc' ? 1 : -1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate<PopulatedNames>(POPULATE_NAMES)
        .lean(),
    ]);

    return {
      items: showings.map((showing) =>
        ShowingDetailsDto.fromPopulated(showing),
      ),
      total,
      page,
      limit,
    };
  }

  async get(id: string): Promise<ShowingDetailsDto> {
    const showing = await this.showings
      .findById(toObjectId(id))
      .select({ seats: 0, bookings: 0 })
      .populate<PopulatedNames>(POPULATE_NAMES)
      .lean();
    if (!showing) {
      throw showingNotFound(id);
    }
    return ShowingDetailsDto.fromPopulated(showing);
  }

  async seats(id: string): Promise<ShowingSeatDto[]> {
    const showing = await this.showings
      .findById(toObjectId(id))
      .select({ seats: 1 })
      .lean();
    if (!showing) {
      throw showingNotFound(id);
    }
    return showing.seats.map(({ row, seat, bookingId }) => ({
      row,
      seat,
      isBooked: bookingId !== null,
    }));
  }

  async listBookings(): Promise<BookingResponseDto[]> {
    // Bookings live inside showings, so they are collected from every showing.
    const rows = await this.showings.aggregate<{
      showingId: Types.ObjectId;
      booking: Booking;
    }>([
      { $unwind: '$bookings' },
      { $sort: { 'bookings.createdAt': 1, 'bookings._id': 1 } },
      { $project: { _id: 0, showingId: '$_id', booking: '$bookings' } },
    ]);
    return rows.map(({ showingId, booking }) =>
      BookingResponseDto.fromSubdocument(showingId, booking),
    );
  }

  async bookingsFor(id: string): Promise<BookingResponseDto[]> {
    const showing = await this.showings
      .findById(toObjectId(id))
      .select({ bookings: 1 })
      .lean();
    if (!showing) {
      throw showingNotFound(id);
    }
    return showing.bookings.map((booking) =>
      BookingResponseDto.fromSubdocument(showing._id, booking),
    );
  }

  async book(
    id: string,
    { seats }: CreateBookingDto,
  ): Promise<BookingResponseDto> {
    const showingId = toObjectId(id);
    const showing = await this.showings
      .findById(showingId)
      .select({ hall: 1, price: 1 })
      .populate<{ hall: { rows: number; seatsPerRow: number } | null }>(
        'hall',
        'rows seatsPerRow',
      )
      .lean();
    if (!showing) {
      throw showingNotFound(id);
    }

    // The update filter cannot tell a missing seat from a booked one,
    // so hall bounds are checked before the update. Duplicate seats are
    // already rejected by CreateBookingDto.
    const { hall } = showing;
    if (
      !hall ||
      seats.some(({ row, seat }) => row > hall.rows || seat > hall.seatsPerRow)
    ) {
      throw new BadRequestException(
        `A requested seat is outside the hall (rows 1-${hall?.rows ?? 0}, seats 1-${hall?.seatsPerRow ?? 0})`,
      );
    }

    const booking: Booking = {
      _id: new Types.ObjectId(),
      seats: seats.map(({ row, seat }) => ({ row, seat })),
      totalPrice: showing.price * seats.length,
      createdAt: new Date(),
    };

    // One atomic update: the filter requires every seat to be free,
    // $set marks the seats and $push stores the booking.
    const result = await this.showings.updateOne(
      {
        _id: showingId,
        $and: seats.map(({ row, seat }) => ({
          seats: { $elemMatch: { row, seat, bookingId: null } },
        })),
      },
      {
        $set: { 'seats.$[target].bookingId': booking._id },
        $push: { bookings: booking },
      },
      {
        arrayFilters: [
          {
            $or: seats.map(({ row, seat }) => ({
              'target.row': row,
              'target.seat': seat,
            })),
          },
        ],
      },
    );
    if (result.matchedCount === 0) {
      throw new ConflictException(
        'At least one requested seat is already booked for this showing',
      );
    }

    return BookingResponseDto.fromSubdocument(showingId, booking);
  }

  async cancel(id: string): Promise<void> {
    const bookingId = toObjectId(id);
    // The showing is found by its nested booking; seats are freed and
    // the booking is removed in the same update.
    const result = await this.showings.updateOne(
      { 'bookings._id': bookingId },
      {
        $set: { 'seats.$[target].bookingId': null },
        $pull: { bookings: { _id: bookingId } },
      },
      { arrayFilters: [{ 'target.bookingId': bookingId }] },
    );
    if (result.matchedCount === 0) {
      throw new NotFoundException(`Booking ${id} does not exist`);
    }
  }
}

function showingNotFound(id: string): NotFoundException {
  return new NotFoundException(`Showing ${id} does not exist`);
}
