import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';
import { env } from '../config/env.js';
import { ApiError, asyncHandler } from '../utils/api.js';

export const ADMIN_COOKIE = 'maareva_admin';

export const requireAdmin = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[ADMIN_COOKIE];
  if (!token) throw new ApiError(401, 'UNAUTHORIZED', 'Admin sign-in is required.');
  let claims;
  try {
    claims = jwt.verify(token, env.jwtSecret, { issuer: 'maareva-api', audience: 'maareva-admin' });
  } catch {
    throw new ApiError(401, 'UNAUTHORIZED', 'Admin sign-in is required.');
  }
  const admin = await Admin.findOne({ _id: claims.sub, active: true }).select('_id name email');
  if (!admin) throw new ApiError(401, 'UNAUTHORIZED', 'Admin sign-in is required.');
  req.admin = admin;
  next();
});

