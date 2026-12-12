import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ collection: 'halls', versionKey: false })
export class Hall {
  @Prop({ type: String, required: true, unique: true })
  name!: string;

  @Prop({ type: Number, required: true, min: 1 })
  rows!: number;

  @Prop({ type: Number, required: true, min: 1 })
  seatsPerRow!: number;
}

export type HallDocument = HydratedDocument<Hall>;
export const HallSchema = SchemaFactory.createForClass(Hall);
