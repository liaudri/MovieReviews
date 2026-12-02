import { z } from 'zod';
export const createReviewSchema = z.object({ rating: z.number().int().min(1).max(10), text: z.string().trim().min(1).max(3000) });
export const updateReviewSchema = createReviewSchema.partial().refine((v) => Object.keys(v).length > 0, { message: 'At least one field is required.' });
