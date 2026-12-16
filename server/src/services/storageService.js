import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { env } from '../config/env.js';
import { getMediaBucket, isWorkersRuntime } from '../config/runtime.js';
import { AppError } from '../middleware/errorHandler.js';

const EXT_BY_MIME = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

export async function saveUploadedImage({ buffer, mimeType, subfolder = 'general' }) {
  const safeFolder = String(subfolder).replace(/[^a-z0-9_-]/gi, '');
  const ext = EXT_BY_MIME[mimeType];
  if (!ext) {
    throw new AppError('Unsupported image MIME type.', 400);
  }

  const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
  const key = `${safeFolder}/${filename}`;
  const bucket = getMediaBucket();

  if (bucket) {
    await bucket.put(key, buffer, {
      httpMetadata: {
        contentType: mimeType,
        cacheControl: 'public, max-age=604800',
      },
    });
    return { key, filename, url: `/uploads/${key}` };
  }

  if (isWorkersRuntime()) {
    throw new AppError(
      'Persistent image storage (Cloudflare R2 binding MEDIA_BUCKET) is not configured in this Worker environment.',
      503
    );
  }

  // Local Node.js development fallback
  const destDir = path.join(env.UPLOAD_DIR, safeFolder);
  fs.mkdirSync(destDir, { recursive: true });
  await fs.promises.writeFile(path.join(destDir, filename), buffer);
  return { key, filename, url: `/uploads/${key}` };
}

export async function readUploadedImage(subfolder, filename) {
  const safeFolder = String(subfolder).replace(/[^a-z0-9_-]/gi, '');
  const safeFile = path.basename(String(filename));
  const key = `${safeFolder}/${safeFile}`;
  const bucket = getMediaBucket();

  if (bucket) {
    const obj = await bucket.get(key);
    if (!obj) return null;
    const arrayBuffer = await obj.arrayBuffer();
    return {
      body: Buffer.from(arrayBuffer),
      contentType: obj.httpMetadata?.contentType || 'application/octet-stream',
    };
  }

  return null;
}
