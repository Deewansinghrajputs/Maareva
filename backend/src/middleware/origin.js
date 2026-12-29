import { env } from '../config/env.js';
import { ApiError } from '../utils/api.js';

const allowedOrigins = new Set(env.frontendOrigin.split(',').map(value => value.trim()).filter(Boolean));
const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

export function verifyAdminOrigin(req, _res, next) {
  if (safeMethods.has(req.method)) return next();
  const origin = req.get('origin');
  if (!origin || !allowedOrigins.has(origin)) {
    return next(new ApiError(403, 'ORIGIN_NOT_ALLOWED', 'This request origin is not allowed.'));
  }
  next();
}

