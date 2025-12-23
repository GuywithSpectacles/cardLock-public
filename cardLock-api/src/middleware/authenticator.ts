import { Request, Response, NextFunction } from 'express';
import {
  AppError,
  AuthenticationError,
  AuthorizationError,
  catchAsync,
} from './errorHandler.js';
import { logger } from '../config/logger.js';
import {
  TokenPayload,
  UserRole,
  PERMISSIONS,
  AuthenticatedUser,
} from '../types/auth.types.js';

// Extended Request interface with user context
export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

// Token verification service interface
interface TokenVerificationService {
  verifyToken(token: string): TokenPayload;
  getCurrentUser(userId: string): Promise<AuthenticatedUser>;
}

export class AuthenticatorMiddleware {
  constructor(private tokenService: TokenVerificationService) {}

  // Main authentication middleware
  authenticate = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      // Extract token from various sources
      const token = this.extractToken(req);
      
      if (!token) {
        throw new AuthenticationError('Access token required');
      }

      try {
        // Verify token
        const decoded = this.tokenService.verifyToken(token);

        // Verify user still exists and is active
        const user = await this.tokenService.getCurrentUser(decoded.id);

        // Attach user to request
        req.user = user;

        next();
      } catch (error: any) {
        logger.error('Authentication failed:', {
          error: error.message,
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          path: req.path,
        });

        throw error;
      }
    }
  );

  // Optional authentication - doesn't throw if no token
  optionalAuth = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const token = this.extractToken(req);

      if (!token) {
        return next(); // Continue without authentication
      }

      try {
        const decoded = this.tokenService.verifyToken(token);
        const user = await this.tokenService.getCurrentUser(decoded.id);
        req.user = user;
      } catch (error: any) {
        // Log but don't throw for optional auth
        logger.debug('Optional auth failed:', error.message);
      }

      next();
    }
  );

  // Role-based authorization
  authorizeRoles = (...allowedRoles: UserRole[]) => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      if (!req.user) {
        throw new AuthenticationError('Authentication required');
      }

      if (!allowedRoles.includes(req.user.role)) {
        logger.warn('Unauthorized access attempt:', {
          userId: req.user.id,
          userRole: req.user.role,
          requiredRoles: allowedRoles,
          endpoint: req.path,
          method: req.method,
          ip: req.ip,
        });

        throw new AuthorizationError(
          `Access denied. Required roles: ${allowedRoles.join(', ')}`
        );
      }

      next();
    };
  };

  // Permission-based authorization
  requirePermission = (permission: string) => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      if (!req.user) {
        throw new AuthenticationError('Authentication required');
      }

      const userPermissions = PERMISSIONS[req.user.role];

      if (!userPermissions.includes(permission)) {
        logger.warn('Permission denied:', {
          userId: req.user.id,
          userRole: req.user.role,
          requiredPermission: permission,
          userPermissions,
          endpoint: req.path,
          method: req.method,
        });

        throw new AuthorizationError(
          `Permission denied. Required permission: ${permission}`
        );
      }

      next();
    };
  };

  // Admin-only middleware
  requireAdmin = this.authorizeRoles('admin');

  // User or Admin middleware
  requireUser = this.authorizeRoles('admin', 'user');

  // Self or Admin access (for profile operations)
  requireSelfOrAdmin = (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) => {
    if (!req.user) {
      throw new AuthenticationError('Authentication required');
    }

    const targetUserId = req.params.id || req.params.userId;
    const isAdmin = req.user.role === 'admin';
    const isSelf = req.user.id === targetUserId;

    if (!isAdmin && !isSelf) {
      logger.warn('Unauthorized self/admin access attempt:', {
        userId: req.user.id,
        targetUserId,
        userRole: req.user.role,
        endpoint: req.path,
      });

      throw new AuthorizationError(
        'Access denied. Admin privileges or self-access required'
      );
    }

    next();
  };

  // Email verification requirement
  requireEmailVerification = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      if (!req.user) {
        throw new AuthenticationError('Authentication required');
      }

      // Get fresh user data to check email verification
      const user = await this.tokenService.getCurrentUser(req.user.id);

      if (!user.emailVerifiedAt) {
        throw new AuthorizationError(
          'Email verification required. Please verify your email address.'
        );
      }

      next();
    }
  );

  // Rate limiting for sensitive operations
  rateLimitSensitive = (
    maxRequests: number = 5,
    windowMs: number = 15 * 60 * 1000
  ) => {
    const attempts = new Map<string, { count: number; resetTime: number }>();

    return (req: Request, res: Response, next: NextFunction) => {
      const identifier = this.getClientIdentifier(req);
      const now = Date.now();

      const clientAttempts = attempts.get(identifier);

      if (!clientAttempts || now > clientAttempts.resetTime) {
        attempts.set(identifier, { count: 1, resetTime: now + windowMs });
        return next();
      }

      if (clientAttempts.count >= maxRequests) {
        logger.warn('Rate limit exceeded:', {
          identifier,
          attempts: clientAttempts.count,
          endpoint: req.path,
          method: req.method,
        });

        throw new AppError('Too many attempts. Please try again later.', 429);
      }

      clientAttempts.count++;
      next();
    };
  };

  // Extract token from request
  private extractToken(req: Request): string | null {
    // Check Authorization header
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }

    // Check cookies
    const cookieToken = req.cookies?.auth_token;
    if (cookieToken) {
      return cookieToken;
    }

    // Check query parameter (less secure, use sparingly)
    const queryToken = req.query.token as string;
    if (queryToken) {
      logger.warn('Token provided via query parameter:', {
        ip: req.ip,
        path: req.path,
        userAgent: req.get('User-Agent'),
      });
      return queryToken;
    }

    return null;
  }

  // Get client identifier for rate limiting
  private getClientIdentifier(req: Request): string {
    // Prefer user ID if authenticated
    if ((req as AuthenticatedRequest).user?.id) {
      return `user:${(req as AuthenticatedRequest).user!.id}`;
    }

    // Fall back to IP + User Agent
    return `${req.ip}:${req.get('User-Agent') || 'unknown'}`;
  }
}

// Factory function to create middleware with dependencies
export const createAuthenticator = (tokenService: TokenVerificationService) => {
  return new AuthenticatorMiddleware(tokenService);
};

// Utility function to check if user has permission
export const hasPermission = (
  userRole: UserRole,
  permission: string
): boolean => {
  return PERMISSIONS[userRole].includes(permission);
};

// Utility function to check if user can access resource
export const canAccessResource = (
  user: AuthenticatedUser,
  resourceOwnerId: string
): boolean => {
  return user.role === 'admin' || user.id === resourceOwnerId;
};

// Security headers middleware
export const setSecurityHeaders = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Remove sensitive headers
  res.removeHeader('X-Powered-By');

  // Set security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Set CORS headers if needed
  if (process.env.NODE_ENV === 'development') {
    res.setHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }

  next();
};

// Export specific middleware functions for backwards compatibility
