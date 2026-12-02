import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Movie } from '../src/models/Movie.js';
import { signToken } from '../src/middleware/auth.js';

process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';

const memory = await MongoMemoryServer.create();
await mongoose.connect(memory.getUri());

let adminToken: string;
let userToken: string;

before(async () => {
  const admin = await User.create({ name: 'Movie Admin', email: 'admin@example.com', passwordHash: 'test-hash', role: 'admin' });
  const user = await User.create({ name: 'Regular User', email: 'user@example.com', passwordHash: 'test-hash', role: 'user' });
  adminToken = signToken({ id: admin.id, role: 'admin' });
  userToken = signToken({ id: user.id, role: 'user' });
});

beforeEach(async () => {
  await Movie.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  await memory.stop();
});

const validMovie = {
  title: 'The Batman',
  year: 2022,
  genre: 'Action',
  director: 'Matt Reeves',
  actors: ['Robert Pattinson', 'Zoë Kravitz'],
  description: 'A detective investigates a series of crimes in Gotham.',
};

test('public users can list and view movie details', async () => {
  const created = await request(app).post('/api/movies').set('Authorization', `Bearer ${adminToken}`).send(validMovie);
  assert.equal(created.status, 201);

  const list = await request(app).get('/api/movies');
  assert.equal(list.status, 200);
  assert.equal(list.body.movies.length, 1);
  assert.equal(list.body.movies[0].title, validMovie.title);

  const detail = await request(app).get(`/api/movies/${created.body.movie.id}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.body.movie.genre, validMovie.genre);
  assert.match(detail.body.notice, /details.*may be unavailable/i);
});

test('only admins can create, edit, or delete movies', async () => {
  assert.equal((await request(app).post('/api/movies').send(validMovie)).status, 401);
  assert.equal((await request(app).post('/api/movies').set('Authorization', `Bearer ${userToken}`).send(validMovie)).status, 403);

  const created = await request(app).post('/api/movies').set('Authorization', `Bearer ${adminToken}`).send(validMovie);
  const id = created.body.movie.id;
  assert.equal((await request(app).patch(`/api/movies/${id}`).set('Authorization', `Bearer ${userToken}`).send({ title: 'Changed' })).status, 403);
  assert.equal((await request(app).delete(`/api/movies/${id}`).set('Authorization', `Bearer ${userToken}`)).status, 403);
});

test('movie creation requires title, year, and genre and records the admin creator', async () => {
  assert.equal((await request(app).post('/api/movies').set('Authorization', `Bearer ${adminToken}`).send({ title: 'Incomplete' })).status, 400);

  const response = await request(app).post('/api/movies').set('Authorization', `Bearer ${adminToken}`).send({ title: 'Arrival', year: 2016, genre: 'Sci-Fi' });
  assert.equal(response.status, 201);
  assert.equal(response.body.movie.title, 'Arrival');
  assert.equal(response.body.movie.year, 2016);
  assert.equal(response.body.movie.director, undefined);
  assert.equal(response.body.movie.actors, undefined);
  assert.ok(response.body.movie.createdBy);
});

test('movie creation rejects invalid years, genres, and optional field values', async () => {
  const auth = { Authorization: `Bearer ${adminToken}` };
  assert.equal((await request(app).post('/api/movies').set(auth).send({ ...validMovie, year: 2022.5 })).status, 400);
  assert.equal((await request(app).post('/api/movies').set(auth).send({ ...validMovie, genre: 'Unknown' })).status, 400);
  assert.equal((await request(app).post('/api/movies').set(auth).send({ ...validMovie, actors: 'Robert Pattinson' })).status, 400);
});

test('movie filters can be combined and text filters match partial values without case sensitivity', async () => {
  const auth = { Authorization: `Bearer ${adminToken}` };
  await request(app).post('/api/movies').set(auth).send(validMovie);
  await request(app).post('/api/movies').set(auth).send({ title: 'Batman Begins', year: 2005, genre: 'Action', director: 'Christopher Nolan', actors: ['Christian Bale'] });
  await request(app).post('/api/movies').set(auth).send({ title: 'Arrival', year: 2016, genre: 'Sci-Fi', director: 'Denis Villeneuve' });

  const title = await request(app).get('/api/movies').query({ title: 'bat' });
  assert.equal(title.body.movies.length, 2);
  const combined = await request(app).get('/api/movies').query({ title: 'bat', year: '2022', actor: 'kravitz', genre: 'Action' });
  assert.equal(combined.body.movies.length, 1);
  assert.equal(combined.body.movies[0].title, 'The Batman');
  const missingOptionalInfo = await request(app).get('/api/movies').query({ director: 'unknown' });
  assert.equal(missingOptionalInfo.body.movies.length, 0);
});

test('admins can update movie fields and invalid or missing IDs receive clear responses', async () => {
  const created = await request(app).post('/api/movies').set('Authorization', `Bearer ${adminToken}`).send(validMovie);
  const id = created.body.movie.id;

  const updated = await request(app).patch(`/api/movies/${id}`).set('Authorization', `Bearer ${adminToken}`).send({ title: 'The Batman: Updated' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.movie.title, 'The Batman: Updated');
  assert.equal(updated.body.movie.year, validMovie.year);

  assert.equal((await request(app).patch('/api/movies/not-an-id').set('Authorization', `Bearer ${adminToken}`).send({ title: 'Nope' })).status, 400);
  assert.equal((await request(app).get(`/api/movies/${new mongoose.Types.ObjectId()}`)).status, 404);
});

test('admins can delete movies', async () => {
  const created = await request(app).post('/api/movies').set('Authorization', `Bearer ${adminToken}`).send(validMovie);
  const id = created.body.movie.id;
  assert.equal((await request(app).delete(`/api/movies/${id}`).set('Authorization', `Bearer ${adminToken}`)).status, 204);
  assert.equal((await request(app).get(`/api/movies/${id}`)).status, 404);
});
