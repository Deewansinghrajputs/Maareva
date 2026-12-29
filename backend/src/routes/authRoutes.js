import { Router } from 'express';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import { bootstrapAdmin, bootstrapAdminStatus, login, logout, me } from '../controllers/authController.js';
import { requireAdmin } from '../middleware/auth.js';
import { verifyAdminOrigin } from '../middleware/origin.js';
import { handleValidation } from '../middleware/validate.js';

const router = Router();
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many sign-in attempts. Try again later.' } } });
const bootstrapLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many setup attempts. Try again later.' } } });

router.get('/bootstrap-status', bootstrapAdminStatus);
router.post('/bootstrap', bootstrapLimiter, verifyAdminOrigin,
  body('name').isString().trim().isLength({ min: 1, max: 120 }),
  body('email').isEmail(),
  body('password').isString().isLength({ min: 12, max: 200 }),
  body('confirmPassword').isString().isLength({ min: 12, max: 200 }),
  handleValidation, bootstrapAdmin,
);
router.post('/login', loginLimiter, verifyAdminOrigin,
  body('email').isEmail().withMessage('Enter a valid email address.'),
  body('password').isString().isLength({ min: 1, max: 200 }).withMessage('Password is required.'),
  handleValidation, login,
);
router.post('/logout', verifyAdminOrigin, logout);
router.get('/me', requireAdmin, me);

export default router;
