import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { body } from 'express-validator';
import { createOrder, trackOrder } from '../controllers/orderController.js';
import { handleValidation } from '../middleware/validate.js';

const router = Router();
const orderLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 8, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many order attempts. Please try again later.' } } });
const trackLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-8', legacyHeaders: false, message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many tracking attempts. Try again later.' } } });

router.post('/', orderLimiter, createOrder);
router.post('/track', trackLimiter,
  body('orderId').isString().trim().isLength({ min: 5, max: 40 }),
  body('mobileNumber').isString().trim().isLength({ min: 10, max: 20 }),
  handleValidation, trackOrder,
);
export default router;
