import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { Film } from '../../films/schemas/film.schema';
import { Hall } from '../../halls/schemas/hall.schema';

/** One seat of the hall inside a showing. bookingId is null while the seat is free. */
@Schema({ _id: false, versionKey: false })
export class ShowingSeat {
  @Prop({ type: Number, required: true, min: 1 })
  row!: number;

  @Prop({ type: Number, required: true, min: 1 })
  seat!: number;

  @Prop({ type: Types.ObjectId, default: null })
  bookingId!: Types.ObjectId | null;
}
export const ShowingSeatSchema = SchemaFactory.createForClass(ShowingSeat);

/** Seat coordinates copied into a booking. */
@Schema({ _id: false, versionKey: false })
export class BookedSeat {
  @Prop({ type: Number, required: true, min: 1 })
  row!: number;

  @Prop({ type: Number, required: true, min: 1 })
  seat!: number;
}
export const BookedSeatSchema = SchemaFactory.createForClass(BookedSeat);

/** A booking stored inside its showing. _id is generated in code before the update. */
@Schema({ versionKey: false })
export class Booking {
  @Prop({ type: Types.ObjectId, required: true })
  _id!: Types.ObjectId;

  @Prop({ type: [BookedSeatSchema], required: true })
  seats!: BookedSeat[];

  @Prop({ type: Number, required: true, min: 1 })
  totalPrice!: number;

  @Prop({ type: Date, required: true })
  createdAt!: Date;
}
export const BookingSchema = SchemaFactory.createForClass(Booking);

@Schema({ collection: 'showings', versionKey: false })
export class Showing {
  @Prop({ type: Types.ObjectId, ref: Film.name, required: true, index: true })
  film!: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: Hall.name, required: true, index: true })
  hall!: Types.ObjectId;

  @Prop({ type: Date, required: true })
  startsAt!: Date;

  /** Ticket price in kopecks. */
  @Prop({ type: Number, required: true, min: 1 })
  price!: number;

  @Prop({ type: [ShowingSeatSchema], default: [] })
  seats!: ShowingSeat[];

  @Prop({ type: [BookingSchema], default: [] })
  bookings!: Booking[];
}

export type ShowingDocument = HydratedDocument<Showing>;
export const ShowingSchema = SchemaFactory.createForClass(Showing);

// Pages are sorted by start time with _id as the tie breaker.
ShowingSchema.index({ startsAt: 1, _id: 1 });
// DELETE /bookings/:id finds the showing by the nested booking id.
ShowingSchema.index({ 'bookings._id': 1 });
