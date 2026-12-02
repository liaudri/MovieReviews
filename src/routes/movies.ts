import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import type { MovieDocument } from '../models/Movie.js';
import { createMovie, deleteMovie, getMovieById, listMovies, updateMovie } from '../services/movieService.js';
import { createMovieSchema, movieFiltersSchema, updateMovieSchema } from '../validation/movieSchemas.js';

const router = Router();
const detailsNotice = 'Some movie details, such as director or actors, may be unavailable.';

function serializeMovie(movie: MovieDocument) {
  const { _id, __v, createdBy, ...fields } = movie.toObject();
  return { id: String(_id), ...fields, createdBy: String(createdBy) };
}

router.get('/', async (request, response) => {
  const parsed = movieFiltersSchema.safeParse(request.query);
  if (!parsed.success) {
    response.status(400).json({ error: 'Invalid movie filters.', details: parsed.error.issues });
    return;
  }

  const movies = await listMovies(parsed.data);
  response.json({ movies: movies.map(serializeMovie) });
});

router.get('/:movieId', async (request, response) => {
  const movie = await getMovieById(request.params.movieId);
  if (!movie) {
    const invalidId = !/^[\da-f]{24}$/i.test(request.params.movieId);
    response.status(invalidId ? 400 : 404).json({ error: invalidId ? 'Invalid movie ID.' : 'Movie not found.' });
    return;
  }

  response.json({ movie: serializeMovie(movie.movie), reviewCount: movie.reviewCount, averageRating: movie.averageRating, notice: detailsNotice });
});

router.post('/', authenticate, requireRole('admin'), async (request, response) => {
  const parsed = createMovieSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: 'Invalid movie data.', details: parsed.error.issues });
    return;
  }

  const movie = await createMovie(parsed.data, request.authUser!.id);
  response.status(201).json({ movie: serializeMovie(movie) });
});

router.patch('/:movieId', authenticate, requireRole('admin'), async (request, response) => {
  const parsed = updateMovieSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: 'Invalid movie data.', details: parsed.error.issues });
    return;
  }

  const movieId = request.params.movieId;
  if (typeof movieId !== 'string') {
    response.status(400).json({ error: 'Invalid movie ID.' });
    return;
  }

  const result = await updateMovie(movieId, parsed.data);
  if (result.kind === 'invalid-id') {
    response.status(400).json({ error: 'Invalid movie ID.' });
    return;
  }
  if (!result.movie) {
    response.status(404).json({ error: 'Movie not found.' });
    return;
  }

  response.json({ movie: serializeMovie(result.movie) });
});

router.delete('/:movieId', authenticate, requireRole('admin'), async (request, response) => {
  const movieId = request.params.movieId;
  if (typeof movieId !== 'string') {
    response.status(400).json({ error: 'Invalid movie ID.' });
    return;
  }

  const result = await deleteMovie(movieId);
  if (result.kind === 'invalid-id') {
    response.status(400).json({ error: 'Invalid movie ID.' });
    return;
  }
  if (!result.deleted) {
    response.status(404).json({ error: 'Movie not found.' });
    return;
  }

  response.sendStatus(204);
});

export default router;
