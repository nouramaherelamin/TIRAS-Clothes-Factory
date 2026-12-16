import { ZodError } from 'zod';
import multer from 'multer';

export class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  if (err instanceof multer.MulterError) {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 5MB size limit.'
        : `File upload error: ${err.message}`;
    return res.status(400).json({ error: msg });
  }

  // Prisma known request errors
  if (err && typeof err.code === 'string' && err.code.startsWith('P')) {
    if (err.code === 'P2002') {
      const fields = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'field';
      return res.status(409).json({
        error: `A record with this ${fields} already exists.`,
      });
    }
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Requested record was not found.' });
    }
    if (err.code === 'P2003') {
      return res.status(400).json({
        error: 'Operation failed due to related record constraints.',
      });
    }
  }

  console.error('[Z7 API Error]', err);
  return res.status(500).json({
    error: 'An internal server error occurred. Please try again later.',
  });
}
