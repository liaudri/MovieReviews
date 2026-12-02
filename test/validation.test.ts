import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOVIE_GENRES } from '../src/constants/genres.js';
import { createMovieSchema, movieFiltersSchema, updateMovieSchema } from '../src/validation/movieSchemas.js';
import { createReviewSchema, updateReviewSchema } from '../src/validation/reviewSchemas.js';

test('movie schema requires the agreed core fields and permits missing optional details', () => {
  assert.equal(createMovieSchema.safeParse({ title: 'Arrival', year: 2016, genre: 'Sci-Fi' }).success, true);
  assert.equal(createMovieSchema.safeParse({ title: 'Arrival' }).success, false);
  assert.equal(createMovieSchema.safeParse({ title: 'Arrival', year: 2016, genre: 'Unknown' }).success, false);
  assert.equal(MOVIE_GENRES.includes('Sci-Fi'), true);
});

test('movie query schema accepts and coerces independent filters', () => {
  const parsed = movieFiltersSchema.safeParse({ title: 'arr', year: '2016', genre: 'Sci-Fi', actor: 'Amy' });
  assert.equal(parsed.success, true);
  if (parsed.success) assert.deepEqual(parsed.data, { title: 'arr', year: 2016, genre: 'Sci-Fi', actor: 'Amy' });
  assert.equal(movieFiltersSchema.safeParse({ year: '2016.5' }).success, false);
});

test('movie updates must contain at least one valid field', () => {
  assert.equal(updateMovieSchema.safeParse({}).success, false);
  assert.equal(updateMovieSchema.safeParse({ description: 'Updated description' }).success, true);
});

test('review schemas accept only whole-number ratings from 1 to 10', () => {
  assert.equal(createReviewSchema.safeParse({ rating: 10, text: 'Excellent' }).success, true);
  assert.equal(createReviewSchema.safeParse({ rating: 0, text: 'Too low' }).success, false);
  assert.equal(createReviewSchema.safeParse({ rating: 7.5, text: 'Decimal' }).success, false);
  assert.equal(createReviewSchema.safeParse({ rating: 11, text: 'Too high' }).success, false);
  assert.equal(updateReviewSchema.safeParse({}).success, false);
});
