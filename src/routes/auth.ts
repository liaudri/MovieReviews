import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { authenticate, signToken } from '../middleware/auth.js';

const router = Router();
const registration = z.object({ name: z.string().trim().min(1).max(100), email: z.email(), password: z.string().min(8).max(72) });
const credentials = z.object({ email: z.email(), password: z.string().min(1) });
const safeUser = (user: { _id: unknown; name: string; email: string; role: string }) => ({ id: String(user._id), name: user.name, email: user.email, role: user.role });

router.post('/register', async (req, res) => {
  const parsed = registration.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid registration data.', details: parsed.error.issues }); return; }
  const email = parsed.data.email.trim().toLowerCase();
  if (await User.exists({ email })) { res.status(409).json({ error: 'An account with this email already exists.' }); return; }
  try {
    const user = await User.create({ name: parsed.data.name, email, passwordHash: await bcrypt.hash(parsed.data.password, 12), role: 'user' });
    res.status(201).json({ user: safeUser(user), token: signToken({ id: user.id, role: user.role }) });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) { res.status(409).json({ error: 'An account with this email already exists.' }); return; }
    throw error;
  }
});

router.post('/login', async (req, res) => {
  const parsed = credentials.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid login data.' }); return; }
  const user = await User.findOne({ email: parsed.data.email.trim().toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) { res.status(401).json({ error: 'Email or password is incorrect.' }); return; }
  res.json({ user: safeUser(user), token: signToken({ id: user.id, role: user.role }) });
});

router.get('/me', authenticate, async (req, res) => {
  const user = await User.findById(req.authUser!.id);
  if (!user) { res.status(401).json({ error: 'Account no longer exists.' }); return; }
  res.json({ user: safeUser(user) });
});

export default router;
