import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { UserRole } from '../models/User.js';

export interface AuthUser { id: string; role: UserRole }
declare global { namespace Express { interface Request { authUser?: AuthUser } } }

function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters.');
  return value;
}

export function signToken(user: AuthUser): string {
  return jwt.sign({ role: user.role }, secret(), { subject: user.id, expiresIn: '1h' });
}

export function authenticate(request: Request, response: Response, next: NextFunction): void {
  const match = request.get('authorization')?.match(/^Bearer\s+(.+)$/i);
  if (!match) { response.status(401).json({ error: 'Authentication required.' }); return; }
  try {
    const payload = jwt.verify(match[1]!, secret());
    if (typeof payload === 'string' || !payload.sub || !['user', 'admin'].includes(String(payload.role))) throw new Error('Invalid token');
    request.authUser = { id: payload.sub, role: payload.role as UserRole };
    next();
  } catch { response.status(401).json({ error: 'Invalid or expired token.' }); }
}

export function requireRole(...roles: UserRole[]) {
  return (request: Request, response: Response, next: NextFunction): void => {
    if (!request.authUser) { response.status(401).json({ error: 'Authentication required.' }); return; }
    if (!roles.includes(request.authUser.role)) { response.status(403).json({ error: 'Insufficient permissions.' }); return; }
    next();
  };
}

export function requireOwnerOrAdmin(getOwnerId: (request: Request) => string | undefined) {
  return (request: Request, response: Response, next: NextFunction): void => {
    const user = request.authUser;
    if (!user) { response.status(401).json({ error: 'Authentication required.' }); return; }
    if (user.role !== 'admin' && getOwnerId(request) !== user.id) { response.status(403).json({ error: 'You may only modify your own resource.' }); return; }
    next();
  };
}
