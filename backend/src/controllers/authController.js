import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import Admin from '../models/Admin.js';
import { ADMIN_COOKIE } from '../middleware/auth.js';
import { env } from '../config/env.js';
import { ApiError, asyncHandler, sendData } from '../utils/api.js';
import { normalizeEmail } from '../utils/normalize.js';

const cookieOptions = {
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  path: '/api/admin',
};

function issueAdminCookie(res, admin) {
  const token = jwt.sign({}, env.jwtSecret, {
    subject: admin.id,
    issuer: 'maareva-api',
    audience: 'maareva-admin',
    expiresIn: env.jwtExpiresIn,
  });
  res.cookie(ADMIN_COOKIE, token, { ...cookieOptions, maxAge: env.jwtCookieMaxAgeMs });
}

export const login = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const admin = await Admin.findOne({ email, active: true }).select('+passwordHash name email');
  const valid = admin && await bcrypt.compare(String(req.body.password || ''), admin.passwordHash);
  if (!valid) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');

  admin.lastLoginAt = new Date();
  await admin.save();
  issueAdminCookie(res, admin);
  sendData(res, { admin: { id: admin.id, name: admin.name, email: admin.email } });
});

export const logout = (_req, res) => {
  res.clearCookie(ADMIN_COOKIE, cookieOptions);
  sendData(res, { loggedOut: true });
};

export const me = (req, res) => sendData(res, { admin: { id: req.admin.id, name: req.admin.name, email: req.admin.email } });

function validBootstrapToken(value) {
  if (!env.adminBootstrapToken) return false;
  const configured = crypto.createHash('sha256').update(env.adminBootstrapToken).digest();
  const presented = crypto.createHash('sha256').update(String(value || '')).digest();
  return crypto.timingSafeEqual(configured, presented);
}

function validateAdminInput(body, { requireConfirmation = false } = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = normalizeEmail(body.email);
  const password = String(body.password || '');
  if (!name || name.length > 120) throw new ApiError(400, 'VALIDATION_ERROR', 'Name is required and must be 120 characters or fewer.');
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) throw new ApiError(400, 'VALIDATION_ERROR', 'Enter a valid email address.');
  if (password.length < 12 || password.length > 200) throw new ApiError(400, 'VALIDATION_ERROR', 'Password must be between 12 and 200 characters.');
  if (requireConfirmation && password !== body.confirmPassword) throw new ApiError(400, 'PASSWORD_MISMATCH', 'Password and confirmation do not match.');
  return { name, email, password };
}

export const bootstrapAdmin = asyncHandler(async (req, res) => {
  const suppliedToken = req.get('x-admin-bootstrap-token') || req.body.bootstrapToken;
  if (!validBootstrapToken(suppliedToken)) throw new ApiError(403, 'BOOTSTRAP_NOT_AVAILABLE', 'Admin setup is not available.');
  await Admin.collection.createIndex({ bootstrapClaim: 1 }, { unique: true, partialFilterExpression: { bootstrapClaim: true } });
  if (await Admin.exists({})) throw new ApiError(409, 'BOOTSTRAP_CLOSED', 'Initial admin setup has already been completed.');
  const { name, email, password } = validateAdminInput(req.body, { requireConfirmation: true });
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const admin = await Admin.create({ name, email, passwordHash, bootstrapClaim: true });
    admin.lastLoginAt = new Date();
    await admin.save();
    issueAdminCookie(res, admin);
    sendData(res, { admin: { id: admin.id, name: admin.name, email: admin.email } }, 201);
  } catch (error) {
    if (error?.code === 11000) throw new ApiError(409, 'BOOTSTRAP_CLOSED', 'Initial admin setup has already been completed.');
    throw error;
  }
});

export const bootstrapAdminStatus = asyncHandler(async (_req, res) => {
  const enabled = Boolean(env.adminBootstrapToken) && !(await Admin.exists({}));
  sendData(res, { enabled });
});

export const createAdmin = asyncHandler(async (req, res) => {
  const { name, email, password } = validateAdminInput(req.body, { requireConfirmation: true });
  const admin = await Admin.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  sendData(res, { admin: { id: admin.id, name: admin.name, email: admin.email } }, 201);
});

