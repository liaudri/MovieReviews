import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Movie } from '../src/models/Movie.js';
import { Review } from '../src/models/Review.js';
import { signToken } from '../src/middleware/auth.js';

process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';
const memory = await MongoMemoryServer.create();
await mongoose.connect(memory.getUri());
let adminToken: string; let userToken: string; let otherToken: string; let movieId: string;
before(async () => {
  const admin = await User.create({ name: 'Admin', email: 'a@test.com', passwordHash: 'x', role: 'admin' });
  const user = await User.create({ name: 'User', email: 'u@test.com', passwordHash: 'x', role: 'user' });
  const other = await User.create({ name: 'Other', email: 'o@test.com', passwordHash: 'x', role: 'user' });
  adminToken = signToken({ id: admin.id, role: 'admin' }); userToken = signToken({ id: user.id, role: 'user' }); otherToken = signToken({ id: other.id, role: 'user' });
});
beforeEach(async () => {
  await Review.deleteMany({}); await Movie.deleteMany({});
  const movie = await Movie.create({ title: 'Test Film', year: 2024, genre: 'Drama', createdBy: new mongoose.Types.ObjectId() }); movieId = movie.id;
});
after(async () => { await mongoose.disconnect(); await memory.stop(); });

test('reviews require login to create, validate ratings, and enforce one per user/movie', async () => {
  assert.equal((await request(app).post(`/api/movies/${movieId}/reviews`).send({ rating: 8, text: 'Good' })).status, 401);
  assert.equal((await request(app).post(`/api/movies/${movieId}/reviews`).set('Authorization', `Bearer ${userToken}`).send({ rating: 11, text: 'Bad' })).status, 400);
  const created = await request(app).post(`/api/movies/${movieId}/reviews`).set('Authorization', `Bearer ${userToken}`).send({ rating: 8, text: 'Good film' });
  assert.equal(created.status, 201); assert.equal(created.body.review.rating, 8);
  const duplicate = await request(app).post(`/api/movies/${movieId}/reviews`).set('Authorization', `Bearer ${userToken}`).send({ rating: 7, text: 'Again' });
  assert.equal(duplicate.status, 409);
});

test('reviews are publicly listed; authors can edit/delete and admins can moderate', async () => {
  const made = await request(app).post(`/api/movies/${movieId}/reviews`).set('Authorization', `Bearer ${userToken}`).send({ rating: 6, text: 'Okay' });
  const id = made.body.review._id;
  assert.equal((await request(app).get(`/api/movies/${movieId}/reviews`)).body.reviews.length, 1);
  assert.equal((await request(app).patch(`/api/reviews/${id}`).set('Authorization', `Bearer ${otherToken}`).send({ rating: 5 })).status, 403);
  assert.equal((await request(app).patch(`/api/reviews/${id}`).set('Authorization', `Bearer ${userToken}`).send({ rating: 9 })).status, 200);
  assert.equal((await request(app).delete(`/api/reviews/${id}`).set('Authorization', `Bearer ${adminToken}`)).status, 204);
});

test('movie details summarize reviews and deleting a movie cascades reviews', async () => {
  await Review.create([{ movie: movieId, author: new mongoose.Types.ObjectId(), rating: 6, text: 'A' }, { movie: movieId, author: new mongoose.Types.ObjectId(), rating: 10, text: 'B' }]);
  const detail = await request(app).get(`/api/movies/${movieId}`);
  assert.equal(detail.body.reviewCount, 2); assert.equal(detail.body.averageRating, 8);
  const emptyMovie = await Movie.create({ title: 'Empty', year: 2023, genre: 'Drama', createdBy: new mongoose.Types.ObjectId() });
  const empty = await request(app).get(`/api/movies/${emptyMovie.id}`);
  assert.equal(empty.body.reviewCount, 0); assert.equal(empty.body.averageRating, null);
  assert.equal((await request(app).delete(`/api/movies/${movieId}`).set('Authorization', `Bearer ${adminToken}`)).status, 204);
  assert.equal(await Review.countDocuments({ movie: movieId }), 0);
});
