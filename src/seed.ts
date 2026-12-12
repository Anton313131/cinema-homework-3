import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AppModule } from './app.module';
import { Film } from './films/schemas/film.schema';
import { hallLayout } from './halls/halls.dto';
import { Hall } from './halls/schemas/hall.schema';
import { Showing } from './showings/schemas/showing.schema';

// Fixed ids make the seed idempotent: every document is inserted only if its
// _id is missing, so running the script again creates no duplicates.
const id = (hex: string) => new Types.ObjectId(hex);

const films = [
  {
    _id: id('a10000000000000000000001'),
    title: 'The Grand Budapest Hotel',
    durationMinutes: 99,
    releaseYear: 2014,
  },
  {
    _id: id('a10000000000000000000002'),
    title: 'Spirited Away',
    durationMinutes: 125,
    releaseYear: 2001,
  },
];

const halls = [
  {
    _id: id('a20000000000000000000001'),
    name: 'Seed Hall A',
    rows: 5,
    seatsPerRow: 8,
  },
  {
    _id: id('a20000000000000000000002'),
    name: 'Seed Hall B',
    rows: 4,
    seatsPerRow: 6,
  },
];

const bookingId = id('a40000000000000000000001');
const price = 12000;

const showings = [1, 2, 3, 4].map((day, index) => {
  const hall = halls[index % halls.length];
  const isFirst = index === 0;
  return {
    _id: id(`a3000000000000000000000${day}`),
    film: films[index % films.length]._id,
    hall: hall._id,
    startsAt: new Date(Date.UTC(2099, 5, day, 17)),
    price,
    // The first showing carries one booking for row 1, seat 1.
    seats: hallLayout(hall).map(({ row, seat }) => ({
      row,
      seat,
      bookingId: isFirst && row === 1 && seat === 1 ? bookingId : null,
    })),
    bookings: isFirst
      ? [
          {
            _id: bookingId,
            seats: [{ row: 1, seat: 1 }],
            totalPrice: price,
            createdAt: new Date(Date.UTC(2026, 0, 1, 12)),
          },
        ]
      : [],
  };
});

async function insertMissing<T>(
  model: Model<T>,
  documents: { _id: Types.ObjectId }[],
): Promise<number> {
  await model.init();
  const result = await model.bulkWrite(
    documents.map((document) => ({
      updateOne: {
        filter: { _id: document._id },
        update: { $setOnInsert: document },
        upsert: true,
      },
    })),
  );
  return result.upsertedCount;
}

async function seed(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    const counts = {
      films: await insertMissing(
        app.get<Model<Film>>(getModelToken(Film.name)),
        films,
      ),
      halls: await insertMissing(
        app.get<Model<Hall>>(getModelToken(Hall.name)),
        halls,
      ),
      showings: await insertMissing(
        app.get<Model<Showing>>(getModelToken(Showing.name)),
        showings,
      ),
    };
    console.log(
      `Inserted ${counts.films} films, ${counts.halls} halls, ${counts.showings} showings (existing ones were skipped)`,
    );
  } finally {
    await app.close();
  }
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
