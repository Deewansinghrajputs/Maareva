import { validationResult } from 'express-validator';
import { ApiError } from '../utils/api.js';

export function handleValidation(req, _res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const details = result.array({ onlyFirstError: true }).map(({ path, msg }) => ({ field: path, message: msg }));
    return next(new ApiError(400, 'VALIDATION_ERROR', 'Please check the submitted information.', details));
  }
  next();
}

