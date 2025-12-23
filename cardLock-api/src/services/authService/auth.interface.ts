// src/services/authService/auth.interface.js
import { Response } from 'express';
import {
  TokenPayload,
  JWTTokens,
  AuthResult,
  RefreshResult,
  LoginRequest,
  RegisterRequest,
  AuthenticatedUser,
} from '../../types/auth.types.js';

export interface IAuthService {
  // Core authentication methods
  register(userData: RegisterRequest): Promise<AuthResult>;
  login(credentials: LoginRequest): Promise<AuthResult>;
  loginWithCookies(
    res: Response,
    credentials: LoginRequest
  ): Promise<AuthResult>;
  refreshToken(refreshToken: string): Promise<RefreshResult>;
  logout(res: Response): { message: string };

  // User management
  getCurrentUser(userId: string): Promise<AuthenticatedUser>;
  changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void>;

  // Token operations
  verifyToken(token: string): TokenPayload;
  validateTokenSilently(token: string): TokenPayload | null;

  // Utility methods
  generatePasswordResetToken(userId: string): string;
  generateEmailVerificationToken(userId: string, email: string): string;
}

// Token service interface for dependency injection
export interface ITokenService {
  verifyToken(token: string): TokenPayload;
  getCurrentUser(userId: string): Promise<AuthenticatedUser>;
}

// Cookie service interface
export interface ICookieService {
  setAuthCookies(
    res: Response,
    accessToken: string,
    refreshToken: string
  ): void;
  clearAuthCookies(res: Response): void;
  extractTokenFromRequest(req: any): string | null;
}

// Password service interface
export interface IPasswordService {
  hashPassword(password: string): Promise<string>;
  verifyPassword(
    plainPassword: string,
    hashedPassword: string
  ): Promise<boolean>;
  validatePasswordStrength(password: string): {
    isValid: boolean;
    errors: string[];
  };
}

// Auth validation interface
export interface IAuthValidator {
  validateRegisterData(data: RegisterRequest): {
    isValid: boolean;
    errors: string[];
  };
  validateLoginData(data: LoginRequest): { isValid: boolean; errors: string[] };
  validatePasswordChange(
    currentPassword: string,
    newPassword: string
  ): { isValid: boolean; errors: string[] };
}

// Rate limiting interface
export interface IRateLimiter {
  checkRateLimit(
    identifier: string,
    maxRequests: number,
    windowMs: number
  ): Promise<boolean>;
  incrementAttempt(identifier: string): Promise<void>;
  resetAttempts(identifier: string): Promise<void>;
}

// Session management interface
export interface ISessionService {
  createSession(userId: string, deviceInfo?: any): Promise<string>;
  validateSession(sessionId: string): Promise<boolean>;
  invalidateSession(sessionId: string): Promise<void>;
  invalidateAllUserSessions(userId: string): Promise<void>;
}

// Auth events interface
export interface IAuthEvents {
  onLogin(userId: string, metadata?: any): Promise<void>;
  onLogout(userId: string, metadata?: any): Promise<void>;
  onPasswordChange(userId: string, metadata?: any): Promise<void>;
  onFailedLogin(email: string, metadata?: any): Promise<void>;
  onRegistration(userId: string, metadata?: any): Promise<void>;
}

// Security audit interface
export interface ISecurityAudit {
  logSecurityEvent(
    event: string,
    userId?: string,
    metadata?: any
  ): Promise<void>;
  flagSuspiciousActivity(
    userId: string,
    reason: string,
    metadata?: any
  ): Promise<void>;
  checkAccountLockout(
    userId: string
  ): Promise<{ isLocked: boolean; unlockAt?: Date }>;
}
