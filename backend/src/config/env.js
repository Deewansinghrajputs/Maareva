import dotenv from 'dotenv';

dotenv.config();

const required = ['MONGODB_URI'];
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}
if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters long.');
}

const sameSite = (process.env.COOKIE_SAME_SITE || 'lax').toLowerCase();
if (!['strict', 'lax', 'none'].includes(sameSite)) {
  throw new Error('COOKIE_SAME_SITE must be strict, lax, or none.');
}
if (sameSite === 'none' && process.env.COOKIE_SECURE !== 'true') {
  throw new Error('COOKIE_SECURE=true is required with SameSite=None.');
}
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '8h';
const jwtDurationMatch = /^(\d+)(s|m|h|d)$/.exec(jwtExpiresIn);
if (!jwtDurationMatch || Number(jwtDurationMatch[1]) < 1) {
  throw new Error('JWT_EXPIRES_IN must use a positive duration such as 30m, 8h, or 1d.');
}
if (!Number.isSafeInteger(Number(jwtDurationMatch[1]))) {
  throw new Error('JWT_EXPIRES_IN duration is too large.');
}
if (process.env.ADMIN_BOOTSTRAP_TOKEN && process.env.ADMIN_BOOTSTRAP_TOKEN.length < 32) {
  throw new Error('ADMIN_BOOTSTRAP_TOKEN must be at least 32 characters long.');
}
const jwtUnitMs = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[jwtDurationMatch[2]];

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn,
  jwtCookieMaxAgeMs: Number(jwtDurationMatch[1]) * jwtUnitMs,
  adminBootstrapToken: process.env.ADMIN_BOOTSTRAP_TOKEN || '',
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  cookieSameSite: sameSite,
  cookieSecure: process.env.COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production',
};

