import mongoose from 'mongoose';

export async function connectToDatabase(): Promise<void> {
  const uri = process.env.MONGODB_URI;

  if (!uri || uri.includes('<database-user>') || uri.includes('<cluster-host>')) {
    throw new Error('Set MONGODB_URI in your local .env file before starting the API.');
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB Atlas');
}
