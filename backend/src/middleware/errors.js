import mongoose from 'mongoose';
import { ApiError } from '../utils/api.js';

export function notFound(_req, _res, next) {
  next(new ApiError(404, 'NOT_FOUND', 'The requested resource was not found.'));
}

export function errorHandler(error, _req, res, _next) {
  if (res.headersSent) return;
  if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.values(error.errors).map(item => ({ field: item.path, message: item.message }));
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Please check the submitted information.', details } });
  }
  if (error instanceof mongoose.Error.CastError) {
    return res.status(400).json({ success: false, error: { code: 'INVALID_ID', message: 'The supplied identifier is invalid.' } });
  }
  if (error?.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0];
    return res.status(409).json({ success: false, error: { code: 'DUPLICATE_VALUE', message: `A record with that ${field || 'value'} already exists.` } });
  }
  if (error instanceof ApiError) {
    const payload = { code: error.code, message: error.message };
    if (error.details) payload.details = error.details;
    return res.status(error.status).json({ success: false, error: payload });
  }
  if (error?.name === 'MulterError') {
    return res.status(400).json({ success: false, error: { code: 'UPLOAD_ERROR', message: error.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5 MB or smaller.' : 'The image could not be uploaded.' } });
  }
  if (process.env.NODE_ENV !== 'production') console.error(error);
  return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' } });
}

