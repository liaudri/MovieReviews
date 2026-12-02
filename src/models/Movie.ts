import mongoose, { Schema } from 'mongoose';
import type { MovieGenre } from '../constants/genres.js';
import { MOVIE_GENRES } from '../constants/genres.js';

export interface MovieDocument extends mongoose.Document {
  title: string;
  year: number;
  genre: MovieGenre;
  director?: string;
  actors?: string[];
  description?: string;
  createdBy: mongoose.Types.ObjectId;
}

const movieSchema = new Schema<MovieDocument>({
  title: { type: String, required: true, trim: true, maxlength: 200 },
  year: { type: Number, required: true, min: 1, validate: Number.isInteger },
  genre: { type: String, required: true, enum: MOVIE_GENRES },
  director: { type: String, trim: true, maxlength: 100 },
  actors: { type: [{ type: String, trim: true, maxlength: 100 }], default: undefined },
  description: { type: String, trim: true, maxlength: 2000 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

movieSchema.index({ title: 1 });
movieSchema.index({ year: 1, genre: 1 });

export const Movie = mongoose.model<MovieDocument>('Movie', movieSchema);
