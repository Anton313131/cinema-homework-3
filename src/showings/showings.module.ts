import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { FilmsModule } from '../films/films.module';
import { HallsModule } from '../halls/halls.module';
import { BookingsController } from './bookings.controller';
import { Showing, ShowingSchema } from './schemas/showing.schema';
import { ShowingsController } from './showings.controller';
import { ShowingsService } from './showings.service';

@Module({
  imports: [
    FilmsModule,
    HallsModule,
    MongooseModule.forFeature([{ name: Showing.name, schema: ShowingSchema }]),
  ],
  controllers: [ShowingsController, BookingsController],
  providers: [ShowingsService],
})
export class ShowingsModule {}
