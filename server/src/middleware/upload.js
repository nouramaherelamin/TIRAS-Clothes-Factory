import multer from 'multer';
import { AppError } from './errorHandler.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

/**
 * Memory-based Multer 2.x uploader — compatible with both Node.js and Cloudflare Workers.
 * Persisting validated file buffers is delegated to storageService (Cloudflare R2 or local disk).
 */
export function createImageUploader() {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: MAX_FILE_SIZE_BYTES,
      files: 6,
    },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        return cb(new AppError('Only JPEG, PNG, WEBP, and AVIF image files are allowed.', 400));
      }
      cb(null, true);
    },
  });
}
