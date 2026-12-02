import swaggerJsdoc from 'swagger-jsdoc';
import { MOVIE_GENRES } from '../constants/genres.js';

const movieIdParameter = {
  name: 'movieId',
  in: 'path',
  required: true,
  description: '24-character MongoDB movie ID.',
  schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' },
};

const reviewIdParameter = {
  name: 'reviewId',
  in: 'path',
  required: true,
  description: '24-character MongoDB review ID.',
  schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' },
};

const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } },
});

const spec = {
  openapi: '3.0.3',
  info: {
    title: 'Movie Reviews API',
    version: '1.0.0',
    description: 'Manage movie listings, user accounts, and movie reviews.',
  },
  servers: [{ url: 'http://localhost:3000', description: 'Local development server' }],
  tags: [
    { name: 'Health', description: 'Service health' },
    { name: 'Authentication', description: 'Registration, login, and the current user profile' },
    { name: 'Movies', description: 'Public movie discovery and admin movie management' },
    { name: 'Reviews', description: 'Public review reading and authenticated review management' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      ApiError: {
        type: 'object', required: ['error'],
        properties: {
          error: { type: 'string', example: 'Invalid movie data.' },
          details: { type: 'array', items: { type: 'object', additionalProperties: true } },
        },
      },
      User: {
        type: 'object', required: ['id', 'name', 'email', 'role'],
        properties: {
          id: { type: 'string', example: '65a123456789012345678901' },
          name: { type: 'string', example: 'Alex User' },
          email: { type: 'string', format: 'email', example: 'alex@example.com' },
          role: { type: 'string', enum: ['user', 'admin'] },
        },
      },
      RegisterInput: {
        type: 'object', required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', minLength: 1, maxLength: 100 },
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 8, maxLength: 72, format: 'password' },
        },
      },
      LoginInput: {
        type: 'object', required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', format: 'password' },
        },
      },
      AuthResponse: {
        type: 'object', required: ['user', 'token'],
        properties: {
          user: { $ref: '#/components/schemas/User' },
          token: { type: 'string', description: 'JWT access token.' },
        },
      },
      UserResponse: {
        type: 'object', required: ['user'],
        properties: { user: { $ref: '#/components/schemas/User' } },
      },
      MovieInput: {
        type: 'object', required: ['title', 'year', 'genre'],
        properties: {
          title: { type: 'string', minLength: 1, maxLength: 200, example: 'The Batman' },
          year: { type: 'integer', minimum: 1, example: 2022 },
          genre: { type: 'string', enum: MOVIE_GENRES, example: 'Action' },
          director: { type: 'string', minLength: 1, maxLength: 100, example: 'Matt Reeves' },
          actors: { type: 'array', maxItems: 50, items: { type: 'string', minLength: 1, maxLength: 100 }, example: ['Robert Pattinson', 'Zoë Kravitz'] },
          description: { type: 'string', minLength: 1, maxLength: 2000 },
        },
      },
      MoviePatch: {
        type: 'object', description: 'All fields are optional; send at least one field.',
        properties: {
          title: { type: 'string', minLength: 1, maxLength: 200 },
          year: { type: 'integer', minimum: 1 },
          genre: { type: 'string', enum: MOVIE_GENRES },
          director: { type: 'string', minLength: 1, maxLength: 100 },
          actors: { type: 'array', maxItems: 50, items: { type: 'string', minLength: 1, maxLength: 100 } },
          description: { type: 'string', minLength: 1, maxLength: 2000 },
        },
      },
      Movie: {
        type: 'object', required: ['id', 'title', 'year', 'genre', 'createdBy'],
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          year: { type: 'integer' },
          genre: { type: 'string', enum: MOVIE_GENRES },
          director: { type: 'string' },
          actors: { type: 'array', items: { type: 'string' } },
          description: { type: 'string' },
          createdBy: { type: 'string', description: 'ID of the admin who created the movie.' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      MovieResponse: {
        type: 'object', required: ['movie'],
        properties: { movie: { $ref: '#/components/schemas/Movie' } },
      },
      MovieListResponse: {
        type: 'object', required: ['movies'],
        properties: { movies: { type: 'array', items: { $ref: '#/components/schemas/Movie' } } },
      },
      MovieDetailsResponse: {
        type: 'object', required: ['movie', 'reviewCount', 'averageRating', 'notice'],
        properties: {
          movie: { $ref: '#/components/schemas/Movie' },
          reviewCount: { type: 'integer', minimum: 0 },
          averageRating: { type: 'number', minimum: 1, maximum: 10, nullable: true, description: 'Null when no reviews exist.' },
          notice: { type: 'string', example: 'Some movie details, such as director or actors, may be unavailable.' },
        },
      },
      ReviewInput: {
        type: 'object', required: ['rating', 'text'],
        properties: {
          rating: { type: 'integer', minimum: 1, maximum: 10, example: 8 },
          text: { type: 'string', minLength: 1, maxLength: 3000, example: 'An engaging movie.' },
        },
      },
      ReviewPatch: {
        type: 'object', description: 'Both fields are optional; send at least one field.',
        properties: {
          rating: { type: 'integer', minimum: 1, maximum: 10 },
          text: { type: 'string', minLength: 1, maxLength: 3000 },
        },
      },
      Review: {
        type: 'object', required: ['_id', 'movie', 'author', 'rating', 'text'],
        properties: {
          _id: { type: 'string' },
          movie: { type: 'string' },
          author: { type: 'string' },
          rating: { type: 'integer', minimum: 1, maximum: 10 },
          text: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      ReviewResponse: {
        type: 'object', required: ['review'],
        properties: { review: { $ref: '#/components/schemas/Review' } },
      },
      ReviewListResponse: {
        type: 'object', required: ['reviews'],
        properties: { reviews: { type: 'array', items: { $ref: '#/components/schemas/Review' } } },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'], summary: 'Check API health',
        responses: {
          '200': {
            description: 'API is running.',
            content: {
              'application/json': {
                schema: { type: 'object', properties: { status: { type: 'string', example: 'ok' } } },
              },
            },
          },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Authentication'], summary: 'Register a regular user',
        description: 'Public registration always creates a regular user; it cannot assign the admin role.',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterInput' } } } },
        responses: {
          '201': { description: 'Account created.', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } } },
          '400': errorResponse('Invalid registration data.'),
          '409': errorResponse('An account with this email already exists.'),
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Authentication'], summary: 'Log in',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginInput' } } } },
        responses: {
          '200': { description: 'Login successful.', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthResponse' } } } },
          '400': errorResponse('Invalid login data.'), '401': errorResponse('Email or password is incorrect.'),
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Authentication'], summary: 'Get the current user', security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Current user profile.', content: { 'application/json': { schema: { $ref: '#/components/schemas/UserResponse' } } } },
          '401': errorResponse('Authentication is required or the account no longer exists.'),
        },
      },
    },
    '/api/movies': {
      get: {
        tags: ['Movies'], summary: 'Search and list movies',
        description: 'All query parameters are optional and can be combined. Text filters match partial values without case sensitivity; year is an exact match.',
        parameters: [
          { name: 'title', in: 'query', schema: { type: 'string' }, description: 'Partial, case-insensitive title match.' },
          { name: 'year', in: 'query', schema: { type: 'integer', minimum: 1 }, description: 'Exact release year.' },
          { name: 'genre', in: 'query', schema: { type: 'string', enum: MOVIE_GENRES }, description: 'Choose one of the supported genres.' },
          { name: 'director', in: 'query', schema: { type: 'string' }, description: 'Partial, case-insensitive director match.' },
          { name: 'actor', in: 'query', schema: { type: 'string' }, description: 'Partial, case-insensitive match against actor names.' },
          { name: 'description', in: 'query', schema: { type: 'string' }, description: 'Partial, case-insensitive description match.' },
        ],
        responses: {
          '200': { description: 'Matching movies.', content: { 'application/json': { schema: { $ref: '#/components/schemas/MovieListResponse' } } } },
          '400': errorResponse('Invalid movie filters.'),
        },
      },
      post: {
        tags: ['Movies'], summary: 'Add a movie (admin only)', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/MovieInput' } } } },
        responses: {
          '201': { description: 'Movie created.', content: { 'application/json': { schema: { $ref: '#/components/schemas/MovieResponse' } } } },
          '400': errorResponse('Invalid movie data.'), '401': errorResponse('Authentication is required.'), '403': errorResponse('Admin role is required.'),
        },
      },
    },
    '/api/movies/{movieId}': {
      parameters: [movieIdParameter],
      get: {
        tags: ['Movies'], summary: 'Get movie details',
        responses: {
          '200': { description: 'Movie and review summary.', content: { 'application/json': { schema: { $ref: '#/components/schemas/MovieDetailsResponse' } } } },
          '400': errorResponse('Invalid movie ID.'), '404': errorResponse('Movie not found.'),
        },
      },
      patch: {
        tags: ['Movies'], summary: 'Edit a movie (admin only)', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/MoviePatch' } } } },
        responses: {
          '200': { description: 'Movie updated.', content: { 'application/json': { schema: { $ref: '#/components/schemas/MovieResponse' } } } },
          '400': errorResponse('Invalid movie data or movie ID.'), '401': errorResponse('Authentication is required.'), '403': errorResponse('Admin role is required.'), '404': errorResponse('Movie not found.'),
        },
      },
      delete: {
        tags: ['Movies'], summary: 'Delete a movie and its reviews (admin only)', security: [{ bearerAuth: [] }],
        responses: {
          '204': { description: 'Movie and related reviews deleted.' },
          '400': errorResponse('Invalid movie ID.'), '401': errorResponse('Authentication is required.'), '403': errorResponse('Admin role is required.'), '404': errorResponse('Movie not found.'),
        },
      },
    },
    '/api/movies/{movieId}/reviews': {
      parameters: [movieIdParameter],
      get: {
        tags: ['Reviews'], summary: 'List reviews for a movie',
        responses: {
          '200': { description: 'Reviews, newest first.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ReviewListResponse' } } } },
          '400': errorResponse('Invalid movie ID.'), '404': errorResponse('Movie not found.'),
        },
      },
      post: {
        tags: ['Reviews'], summary: 'Write a movie review', security: [{ bearerAuth: [] }],
        description: 'A user can submit one review per movie. Ratings are whole numbers from 1 to 10.',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ReviewInput' } } } },
        responses: {
          '201': { description: 'Review created.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ReviewResponse' } } } },
          '400': errorResponse('Invalid review data or movie ID.'), '401': errorResponse('Authentication is required.'), '404': errorResponse('Movie not found.'), '409': errorResponse('User already reviewed this movie.'),
        },
      },
    },
    '/api/reviews/{reviewId}': {
      parameters: [reviewIdParameter],
      patch: {
        tags: ['Reviews'], summary: 'Edit a review (author or admin)', security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ReviewPatch' } } } },
        responses: {
          '200': { description: 'Review updated.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ReviewResponse' } } } },
          '400': errorResponse('Invalid review data or review ID.'), '401': errorResponse('Authentication is required.'), '403': errorResponse('Only the author or an admin can modify this review.'), '404': errorResponse('Review not found.'),
        },
      },
      delete: {
        tags: ['Reviews'], summary: 'Delete a review (author or admin)', security: [{ bearerAuth: [] }],
        responses: {
          '204': { description: 'Review deleted.' },
          '400': errorResponse('Invalid review ID.'), '401': errorResponse('Authentication is required.'), '403': errorResponse('Only the author or an admin can delete this review.'), '404': errorResponse('Review not found.'),
        },
      },
    },
  },
};

export const openApiSpec = swaggerJsdoc({ definition: spec, apis: [] });
