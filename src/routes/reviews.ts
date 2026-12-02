import { Router } from 'express';
import mongoose from 'mongoose';
import { authenticate, requireOwnerOrAdmin } from '../middleware/auth.js';
import { Movie } from '../models/Movie.js';
import { Review } from '../models/Review.js';
import { createReviewSchema, updateReviewSchema } from '../validation/reviewSchemas.js';
const router = Router();
router.get('/movies/:movieId/reviews', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.movieId)) { res.status(400).json({ error: 'Invalid movie ID.' }); return; }
  if (!await Movie.exists({ _id: req.params.movieId })) { res.status(404).json({ error: 'Movie not found.' }); return; }
  res.json({ reviews: await Review.find({ movie: req.params.movieId }).sort({ createdAt: -1 }).lean() });
});
router.post('/movies/:movieId/reviews', authenticate, async (req, res) => {
  const parsed = createReviewSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid review data.', details: parsed.error.issues }); return; }
  if (!mongoose.isValidObjectId(req.params.movieId)) { res.status(400).json({ error: 'Invalid movie ID.' }); return; }
  if (!await Movie.exists({ _id: req.params.movieId })) { res.status(404).json({ error: 'Movie not found.' }); return; }
  try { res.status(201).json({ review: await Review.create({ ...parsed.data, movie: req.params.movieId, author: req.authUser!.id }) }); }
  catch (e) { if ((e as { code?: number }).code === 11000) { res.status(409).json({ error: 'You have already reviewed this movie.' }); return; } throw e; }
});
router.patch('/reviews/:reviewId', authenticate, async (req, res, next) => {
  try {
    const schema = updateReviewSchema.safeParse(req.body);
    if (!schema.success) { res.status(400).json({ error: 'Invalid review data.', details: schema.error.issues }); return; }
    if (!mongoose.isValidObjectId(req.params.reviewId)) { res.status(400).json({ error: 'Invalid review ID.' }); return; }
    const review = await Review.findById(req.params.reviewId);
    if (!review) { res.status(404).json({ error: 'Review not found.' }); return; }
    if (req.authUser!.role !== 'admin' && String(review.author) !== req.authUser!.id) { res.status(403).json({ error: 'You may only modify your own review.' }); return; }
    Object.assign(review, schema.data); await review.save(); res.json({ review });
  } catch (e) { next(e); }
});
router.delete('/reviews/:reviewId', authenticate, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.reviewId)) { res.status(400).json({ error: 'Invalid review ID.' }); return; }
  const review = await Review.findById(req.params.reviewId);
  if (!review) { res.status(404).json({ error: 'Review not found.' }); return; }
  if (req.authUser!.role !== 'admin' && String(review.author) !== req.authUser!.id) { res.status(403).json({ error: 'You may only modify your own review.' }); return; }
  await review.deleteOne(); res.sendStatus(204);
});
export default router;
