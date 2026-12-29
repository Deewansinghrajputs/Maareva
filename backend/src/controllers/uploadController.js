import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import multer from 'multer';
import { fileTypeFromFile } from 'file-type';
import { ApiError, sendData } from '../utils/api.js';

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
const uploadDirectory = path.resolve(moduleDirectory, '../../uploads/products');

const storage = multer.diskStorage({
  destination: async (_req, _file, callback) => {
    try {
      await fs.mkdir(uploadDirectory, { recursive: true });
      callback(null, uploadDirectory);
    } catch (error) {
      callback(error);
    }
  },
  filename: (_req, file, callback) => {
    const extension = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }[file.mimetype];
    callback(null, `${crypto.randomUUID()}${extension}`);
  },
});

export const uploadProductImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      return callback(new ApiError(400, 'INVALID_IMAGE_TYPE', 'Upload a JPEG, PNG, or WebP image.'));
    }
    callback(null, true);
  },
}).single('image');

export async function saveProductImage(req, res, next) {
  if (!req.file) return next(new ApiError(400, 'IMAGE_REQUIRED', 'Choose an image to upload.'));
  try {
    const detected = await fileTypeFromFile(req.file.path);
    const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);
    if (!detected || !allowed.has(detected.mime)) {
      await fs.unlink(req.file.path).catch(() => {});
      return next(new ApiError(400, 'INVALID_IMAGE_TYPE', 'Upload a valid JPEG, PNG, or WebP image.'));
    }
  } catch (error) {
    await fs.unlink(req.file.path).catch(() => {});
    return next(error);
  }
  sendData(res, { imageUrl: `/uploads/products/${req.file.filename}` }, 201);
}

