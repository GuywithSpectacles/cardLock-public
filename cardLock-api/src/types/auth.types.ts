// src/types/auth.types.ts
import { z } from 'zod';

// Validation schemas
export const registerSchema = z.object({
  email: z.string().email('Invalid email format'),
  firstName: z.string().nullable(), // Changed from z.string()
  lastName: z.string().nullable(),
  businessName: z.string().nullable(),
  address: z.string().nullable(),
  website: z.string().url('Invalid URL format').nullable(),
  noOfCards: z.number().min(0).nullable(),
  currentSuppliers: z.string().nullable(),
  phoneCall: z.string().nullable(),
  contactNumber: z.string().nullable(),
  stateProvince: z.string().nullable(),
  marginCentsPerLiter: z.number().min(0).nullable(),
  notes: z.string().nullable(),
  metadata: z
    .record(z.string(), z.any())
    .nullable()
    .optional()
    .refine((val) => {
      if (!val) return true;
      return Object.keys(val).length <= 50;
    }, 'Metadata cannot have more than 50 keys'),
  // Added role field with default value 'user'
  role: z.enum(['admin', 'user']),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().optional(),
});

export const verifyEmailSchema = z.object({
  userId: z.string().uuid('Invalid user ID format'),
});

// Types derived from schemas
export type RegisterRequest = z.infer<typeof registerSchema>;
export type LoginRequest = z.infer<typeof loginSchema>;
export type ChangePasswordRequest = z.infer<typeof changePasswordSchema>;
export type RefreshTokenRequest = z.infer<typeof refreshTokenSchema>;
export type VerifyEmailRequest = z.infer<typeof verifyEmailSchema>;

// JWT Token interfaces
export interface TokenPayload {
  id: string;
  email: string;
  role: 'admin' | 'user';
  iat?: number;
  exp?: number;
}

export interface JWTTokens {
  accessToken: string;
  refreshToken: string;
}

// Auth result interfaces
export interface AuthResult {
  user: {
    id: string;
    email: string;
    businessName: string | null;
    role: 'admin' | 'user';
    isActive: boolean;
    emailVerifiedAt: Date | null;
    lastLoginAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  };
  tokens: JWTTokens;
}

export interface RefreshResult {
  tokens: JWTTokens;
}

// Auth response interfaces
export interface AuthResponse {
  success: boolean;
  message: string;
  data?: AuthResult;
}

export interface CurrentUserResponse {
  success: boolean;
  data: {
    user: AuthResult['user'];
  };
}

export interface RefreshTokenResponse {
  success: boolean;
  message: string;
  data: RefreshResult;
}

export interface LogoutResponse {
  success: boolean;
  message: string;
}

export interface VerifyEmailResponse {
  success: boolean;
  message: string;
  data: {
    user: AuthResult['user'];
  };
}

// Cookie configuration
export interface CookieConfig {
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'strict' | 'lax' | 'none';
  maxAge: number;
  path: string;
}

// Role-based access control
export type UserRole = 'admin' | 'user';

export interface RolePermissions {
  admin: string[];
  user: string[];
}

// Authentication request with user context
export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  emailVerifiedAt: Date | null;
  businessName: string | null;
}

// Error types
export interface AuthError {
  message: string;
  statusCode: number;
  field?: string;
}

// Constants for token configuration
export const TOKEN_CONFIG = {
  ACCESS_TOKEN_EXPIRES: process.env.JWT_EXPIRES_IN || '15m',
  REFRESH_TOKEN_EXPIRES: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  ISSUER: 'cardlock-api',
  AUDIENCE: 'cardlock-client',
  COOKIE_MAX_AGE: parseInt(process.env.COOKIE_MAX_AGE || '900000'), // 15 minutes
  REFRESH_COOKIE_MAX_AGE: parseInt(
    process.env.REFRESH_COOKIE_MAX_AGE || '604800000'
  ), // 7 days
} as const;

// RBAC permissions
export const PERMISSIONS: RolePermissions = {
  admin: [
    'users:read',
    'users:write',
    'users:delete',
    'users:verify-email',
    'auth:refresh',
    'auth:logout',
    'auth:change-password',
    'auth:get-profile',
  ],
  user: [
    'auth:refresh',
    'auth:logout',
    'auth:change-password',
    'auth:get-profile',
  ],
} as const;
