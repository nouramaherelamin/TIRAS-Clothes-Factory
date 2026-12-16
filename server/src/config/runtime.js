let workerEnv = null;

export function setWorkerEnv(envObj) {
  workerEnv = envObj || null;
}

export function getWorkerEnv() {
  return workerEnv;
}

export function isWorkersRuntime() {
  return (
    typeof globalThis.WebSocketPair !== 'undefined' ||
    (typeof navigator !== 'undefined' && navigator.userAgent === 'Cloudflare-Workers') ||
    workerEnv !== null
  );
}

export function getConfig(key, fallback = '') {
  if (workerEnv && workerEnv[key] !== undefined && workerEnv[key] !== null) {
    return String(workerEnv[key]);
  }
  if (typeof process !== 'undefined' && process.env && process.env[key] !== undefined) {
    return String(process.env[key]);
  }
  return fallback;
}

export function getMediaBucket() {
  return workerEnv?.MEDIA_BUCKET || null;
}
