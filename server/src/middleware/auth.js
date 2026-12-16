import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { STAFF_ROLES, hasPermission } from '../config/roles.js';
import { AppError } from './errorHandler.js';

export const AUTH_COOKIE_NAME = 'z7_auth_token';

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role.code,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    maxAge: 8 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    path: '/',
  });
}

function extractToken(req) {
  if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
    return req.cookies[AUTH_COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function authenticate(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError('Authentication required.', 401);
    }

    let payload;
    try {
      payload = jwt.verify(token, env.JWT_SECRET);
    } catch {
      throw new AppError('Session expired or invalid token.', 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: Number(payload.sub) },
      include: { role: true, customerProfile: true },
    });

    if (!user || !user.isActive) {
      throw new AppError('Account is inactive or no longer exists.', 401);
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) return next();
    const payload = jwt.verify(token, env.JWT_SECRET);
    const user = await prisma.user.findUnique({
      where: { id: Number(payload.sub) },
      include: { role: true, customerProfile: true },
    });
    if (user && user.isActive) {
      req.user = user;
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
}

export function requireStaff(req, _res, next) {
  if (!req.user) return next(new AppError('Authentication required.', 401));
  if (!STAFF_ROLES.includes(req.user.role.code)) {
    return next(new AppError('Staff authorization required.', 403));
  }
  next();
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) return next(new AppError('Authentication required.', 401));
    if (req.user.role.code === 'SUPER_ADMIN') return next();
    if (!allowedRoles.includes(req.user.role.code)) {
      return next(new AppError('You do not have permission to access this resource.', 403));
    }
    next();
  };
}

export function requirePermission(permission) {
  return (req, _res, next) => {
    if (!req.user) return next(new AppError('Authentication required.', 401));
    // Protect factory data: public demo staff account is strictly read-only
    if (
      req.user.email === 'demo.staff@z7factory.com' &&
      (permission.endsWith(':write') || !['GET', 'HEAD', 'OPTIONS'].includes(req.method))
    ) {
      return next(
        new AppError('Demo staff account is read-only to protect factory catalog and inventory data.', 403)
      );
    }
    if (!hasPermission(req.user.role.code, req.user.role.permissions, permission)) {
      return next(new AppError(`Missing required permission: ${permission}`, 403));
    }
    next();
  };
}
