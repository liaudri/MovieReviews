import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/auth.js';
import movieRoutes from './routes/movies.js';
import reviewRoutes from './routes/reviews.js';
import swaggerUi from 'swagger-ui-express';
import { openApiSpec } from './config/openapi.js';

export const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/movies', movieRoutes);
app.use('/api', reviewRoutes);
app.get('/api-docs.json', (_request, response) => response.json(openApiSpec));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  console.error('Request failed:', error);
  response.status(500).json({ error: 'Internal server error.' });
});

app.get('/health', (_request, response) => {
  response.json({ status: 'ok' });
});
