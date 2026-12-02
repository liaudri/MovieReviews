# Movie Reviews API

REST API for movies, reviews, and user accounts, built with Express, TypeScript, and MongoDB/Mongoose.

## Setup

1. Install Node.js and run `npm install`.
2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI` to the `movie_reviews` database URI and set a random `JWT_SECRET` of at least 32 characters. Keep `.env` private.
4. Run `npm run dev`.

## Authentication

- `POST /api/auth/register` accepts `{ "name", "email", "password" }`, creates a regular user, and returns `{ user, token }`.
- `POST /api/auth/login` accepts `{ "email", "password" }` and returns `{ user, token }`.
- `GET /api/auth/me` requires `Authorization: Bearer <token>` and returns the current user's safe profile.

Passwords are hashed with bcrypt. Tokens expire after one hour. Roles are `user` and `admin`; public registration cannot assign the admin role. The auth middleware exports `authenticate`, `requireRole`, and `requireOwnerOrAdmin` for later routes.

## Initial admin

Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `.env` (admin password must be at least 12 characters), then run `npm run seed:admin`. The script creates an admin once and refuses to promote an existing regular account.

## Tests and build

- `npm test` runs the auth middleware tests.
- `npm run build` type-checks and compiles the TypeScript source.
