import mongoose from 'mongoose';
import { Movie } from '../models/Movie.js';
import { Review } from '../models/Review.js';
import type { CreateMovieInput, MovieFilters, UpdateMovieInput } from '../validation/movieSchemas.js';

function literalPattern(value: string): RegExp {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(escaped, 'i');
}

export async function listMovies(filters: MovieFilters) {
  const query: Record<string, unknown> = {};

  if (filters.title) query.title = literalPattern(filters.title);
  if (filters.year !== undefined) query.year = filters.year;
  if (filters.genre) query.genre = filters.genre;
  if (filters.director) query.director = literalPattern(filters.director);
  if (filters.actor) query.actors = literalPattern(filters.actor);
  if (filters.description) query.description = literalPattern(filters.description);

  return Movie.find(query).sort({ title: 1, year: 1 }).exec();
}

export async function getMovieById(id: string) {
  if (!mongoose.isValidObjectId(id)) return null;
  const movie = await Movie.findById(id).exec();
  if (!movie) return null;
  const [summary] = await Review.aggregate([{ $match: { movie: movie._id } }, { $group: { _id: null, reviewCount: { $sum: 1 }, averageRating: { $avg: '$rating' } } }]);
  return { movie, reviewCount: summary?.reviewCount ?? 0, averageRating: summary ? Math.round(summary.averageRating * 100) / 100 : null };
}

export async function createMovie(input: CreateMovieInput, creatorId: string) {
  return Movie.create({ ...input, createdBy: creatorId });
}

export async function updateMovie(id: string, input: UpdateMovieInput) {
  if (!mongoose.isValidObjectId(id)) return { kind: 'invalid-id' as const, movie: null };
  const movie = await Movie.findByIdAndUpdate(id, { $set: input }, { new: true, runValidators: true }).exec();
  return { kind: 'valid-id' as const, movie };
}

export async function deleteMovie(id: string) {
  if (!mongoose.isValidObjectId(id)) return { kind: 'invalid-id' as const, deleted: false };
  await Review.deleteMany({ movie: id });
  const result = await Movie.deleteOne({ _id: id }).exec();
  return { kind: 'valid-id' as const, deleted: result.deletedCount > 0 };
}
