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

## Movies

- `GET /api/movies` is public. Optional query filters are `title`, `year`, `genre`, `director`, `actor`, and `description`; filters can be combined. Text filters match partial values without case sensitivity. `year` is an exact year and `genre` must be from the fixed list below.
- `GET /api/movies/:movieId` is public and includes a note that optional movie details may be unavailable.
- `POST /api/movies`, `PATCH /api/movies/:movieId`, and `DELETE /api/movies/:movieId` require an admin token.

Movie title, year, and genre are required. Director, actors, and description are optional. Genres: Action, Adventure, Animation, Comedy, Crime, Documentary, Drama, Fantasy, Horror, Mystery, Romance, Sci-Fi, Thriller, Western.

## Reviews

- `GET /api/movies/:movieId/reviews` lists reviews publicly.
- `POST /api/movies/:movieId/reviews` requires a logged-in user and accepts `{ "rating": 1, "text": "..." }` (rating is a whole number from 1 to 10). Each user may review a movie once.
- `PATCH /api/reviews/:reviewId` and `DELETE /api/reviews/:reviewId` require the review author or an admin.
- Movie details include `reviewCount` and `averageRating` (null when there are no reviews). Deleting a movie deletes its reviews.

## API documentation

- Open Swagger UI at `GET /api-docs`.
- The OpenAPI JSON document is available at `GET /api-docs.json`.
- In Swagger UI, use **Authorize** with a login or registration JWT to try protected endpoints. The movie genre filter is an enum dropdown.

## Initial admin

Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `.env` (admin password must be at least 12 characters), then run `npm run seed:admin`. The script creates an admin once and refuses to promote an existing regular account.

## Tests and build

- `npm test` runs validation unit tests and auth, movie, review, and Swagger API/integration tests. Database tests use an in-memory MongoDB.
- `npm run build` type-checks and compiles the TypeScript source.
