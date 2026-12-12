import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ collection: 'films', versionKey: false })
export class Film {
  @Prop({ type: String, required: true })
  title!: string;

  @Prop({ type: Number, required: true, min: 1 })
  durationMinutes!: number;

  @Prop({ type: Number, required: true })
  releaseYear!: number;
}

export type FilmDocument = HydratedDocument<Film>;
export const FilmSchema = SchemaFactory.createForClass(Film);
