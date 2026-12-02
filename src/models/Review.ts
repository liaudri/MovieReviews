import mongoose, { Schema } from 'mongoose';
export interface ReviewDocument extends mongoose.Document { movie: mongoose.Types.ObjectId; author: mongoose.Types.ObjectId; rating: number; text: string }
const schema = new Schema<ReviewDocument>({
  movie: { type: Schema.Types.ObjectId, ref: 'Movie', required: true },
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 10, validate: Number.isInteger },
  text: { type: String, required: true, trim: true, minlength: 1, maxlength: 3000 },
}, { timestamps: true });
schema.index({ movie: 1, author: 1 }, { unique: true });
schema.index({ movie: 1, createdAt: -1 });
export const Review = mongoose.model<ReviewDocument>('Review', schema);
