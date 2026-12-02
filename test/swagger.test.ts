import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.js';
import { MOVIE_GENRES } from '../src/constants/genres.js';

test('OpenAPI document describes the application endpoints and genre dropdown', async () => {
  const response = await request(app).get('/api-docs.json');

  assert.equal(response.status, 200);
  assert.equal(response.body.openapi, '3.0.3');
  assert.ok(response.body.paths['/api/auth/register']);
  assert.ok(response.body.paths['/api/auth/login']);
  assert.ok(response.body.paths['/api/auth/me']);
  assert.ok(response.body.paths['/api/movies']);
  assert.ok(response.body.paths['/api/movies/{movieId}']);
  assert.ok(response.body.paths['/api/movies/{movieId}/reviews']);
  assert.ok(response.body.paths['/api/reviews/{reviewId}']);

  const genre = response.body.paths['/api/movies'].get.parameters.find((parameter: { name: string }) => parameter.name === 'genre');
  assert.deepEqual(genre.schema.enum, MOVIE_GENRES);
  assert.deepEqual(response.body.paths['/api/movies'].post.security, [{ bearerAuth: [] }]);
  assert.equal(response.body.paths['/api/movies'].post.responses['403'].description.length > 0, true);
});

test('Swagger UI is served at /api-docs', async () => {
  const response = await request(app).get('/api-docs/');
  assert.equal(response.status, 200);
  assert.match(response.text, /swagger-ui/i);
});
