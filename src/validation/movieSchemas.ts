import { z } from 'zod';
import { MOVIE_GENRES } from '../constants/genres.js';

const genre = z.enum(MOVIE_GENRES);

export const createMovieSchema = z.object({
  title: z.string().trim().min(1).max(200),
  year: z.number().int().positive(),
  genre,
  director: z.string().trim().min(1).max(100).optional(),
  actors: z.array(z.string().trim().min(1).max(100)).max(50).optional(),
  description: z.string().trim().min(1).max(2000).optional(),
});

export const updateMovieSchema = createMovieSchema.partial().refine(
  (fields) => Object.keys(fields).length > 0,
  { message: 'At least one movie field must be provided.' },
);

export const movieFiltersSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  year: z.coerce.number().int().positive().optional(),
  genre: genre.optional(),
  director: z.string().trim().min(1).max(100).optional(),
  actor: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().min(1).max(2000).optional(),
});

export type CreateMovieInput = z.infer<typeof createMovieSchema>;
export type UpdateMovieInput = z.infer<typeof updateMovieSchema>;
export type MovieFilters = z.infer<typeof movieFiltersSchema>;
