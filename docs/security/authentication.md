# Authentication & Session Security

- **Password Hashing**: Native Web Crypto `PBKDF2-SHA256` (100,000 iterations, 16-byte cryptographic random salt, constant-time byte comparison) in `server/src/utils/password.js`. Backward-compatible verification for legacy `$2a$`/`$2b$` bcrypt hashes.
- **Session Transport**: Signed JWT (`HS256`, 8-hour default expiry) stored in `HttpOnly`, `SameSite=Lax`, `Path=/` cookies (`Secure=true` in production).
- **Rate Limiting**: Dedicated strict rate limits on `/api/auth/*` (25 requests / 15 min) and `/api/content/messages` (15 requests / 15 min), plus global `/api` protection.
- **Upload Security**: Multer 2.x memory storage with strict MIME allowlist (`image/jpeg`, `image/png`, `image/webp`, `image/avif`) and 5 MB per-file cap.
- **Zero Hardcoded Secrets**: No credentials or secrets exist in frontend source code or committed `.env` files.
