import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { User } from '../src/models/User.js';
import { authenticate, requireRole, signToken } from '../src/middleware/auth.js';
import express from 'express';

process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';
const memory = await MongoMemoryServer.create();
await mongoose.connect(memory.getUri());
const middlewareApp = express();
middlewareApp.get('/private', authenticate, (req, res) => res.json({ id: req.authUser?.id }));
middlewareApp.get('/admin', authenticate, requireRole('admin'), (_req, res) => res.sendStatus(204));
before(async () => { await User.syncIndexes(); });
after(async () => { await mongoose.disconnect(); await memory.stop(); });

test('auth middleware rejects missing tokens and accepts valid tokens', async () => {
  assert.equal((await request(middlewareApp).get('/private')).status, 401);
  const response = await request(middlewareApp).get('/private').set('Authorization', `Bearer ${signToken({ id: 'abc123', role: 'user' })}`);
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, { id: 'abc123' });
});

test('role middleware blocks regular users and permits admins', async () => {
  assert.equal((await request(middlewareApp).get('/admin').set('Authorization', `Bearer ${signToken({ id: 'u1', role: 'user' })}`)).status, 403);
  assert.equal((await request(middlewareApp).get('/admin').set('Authorization', `Bearer ${signToken({ id: 'a1', role: 'admin' })}`)).status, 204);
});

test('registers regular users, hashes passwords and rejects duplicate emails', async () => {
  const body = { name: 'Test User', email: 'TEST@example.com', password: 'GoodPassword123' };
  const first = await request(app).post('/api/auth/register').send(body);
  assert.equal(first.status, 201);
  assert.equal(first.body.user.role, 'user');
  assert.ok(first.body.token);
  assert.equal(first.body.user.passwordHash, undefined);
  const saved = await User.findOne({ email: body.email.toLowerCase() }).select('+passwordHash');
  assert.ok(saved?.passwordHash && saved.passwordHash !== body.password);
  assert.equal((await request(app).post('/api/auth/register').send(body)).status, 409);
});

test('validates registration and authenticates login', async () => {
  assert.equal((await request(app).post('/api/auth/register').send({ name: '', email: 'bad', password: 'short' })).status, 400);
  const login = await request(app).post('/api/auth/login').send({ email: 'test@example.com', password: 'GoodPassword123' });
  assert.equal(login.status, 200);
  assert.ok(login.body.token);
  assert.equal((await request(app).post('/api/auth/login').send({ email: 'test@example.com', password: 'wrong' })).status, 401);
});

test('me requires a token and returns safe profile data', async () => {
  assert.equal((await request(app).get('/api/auth/me')).status, 401);
  const login = await request(app).post('/api/auth/login').send({ email: 'test@example.com', password: 'GoodPassword123' });
  const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
  assert.equal(response.status, 200);
  assert.equal(response.body.user.passwordHash, undefined);
});
