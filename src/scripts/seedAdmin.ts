import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectToDatabase } from '../config/database.js';
import { User } from '../models/User.js';

async function seedAdmin(): Promise<void> {
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!name || !email || !password || password.length < 12) throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters).');
  await connectToDatabase();
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== 'admin') throw new Error('That email belongs to a non-admin account; refusing to change its role.');
    console.log('Admin account already exists.');
    return;
  }
  await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), role: 'admin' });
  console.log('Admin account created.');
}

seedAdmin().catch((error: unknown) => { console.error('Admin seed failed:', error); process.exitCode = 1; }).finally(async () => { await mongoose.disconnect(); });
