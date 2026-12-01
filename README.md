# Movie Reviews API

REST API for managing movies, users, and reviews.

## Setup

1. Install Node.js LTS and npm.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Replace the Atlas URI placeholders with the database user's credentials and cluster host. Keep `.env` private and never commit it.
5. Set a long, private `JWT_SECRET` in `.env`.
6. Run `npm run dev`.

The initial scaffold includes a health endpoint at `GET /health` and connects to
MongoDB Atlas before starting. Mongoose will create the database and collections
when the first model documents are written. Feature routes, authentication,
Swagger, and tests will be added in their planned steps.
