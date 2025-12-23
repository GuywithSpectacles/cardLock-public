// src/services/authService.js
import jwt from 'jsonwebtoken';
import { Response } from 'express';
import { UserService } from '../userService/user.service.js';
import {
  AppError,
  AuthenticationError,
  ValidationError,
  catchAsync,
} from '../../middleware/errorHandler.js';
import { logger } from '../../config/logger.js';
import {
  TokenPayload,
  JWTTokens,
  AuthResult,
  RefreshResult,
  LoginRequest,
  RegisterRequest,
  CookieConfig,
  TOKEN_CONFIG,
  AuthenticatedUser,
} from '../../types/auth.types.js';
import { PasswordUtil } from '../../utils/passwordUtil.js';

export class AuthService {
  private static readonly JWT_SECRET = process.env.JWT_SECRET;
  private static readonly JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
  private static readonly NODE_ENV = process.env.NODE_ENV;

  // Validate JWT secrets on service initialization
  static {
    if (!this.JWT_SECRET || !this.JWT_REFRESH_SECRET) {
      throw new Error(
        'JWT secrets must be configured in environment variables'
      );
    }
  }

  /**
   * Generate JWT tokens for authentication
   */
  private static generateTokens(
    payload: Omit<TokenPayload, 'iat' | 'exp'>
  ): JWTTokens {
    try {
      const tokenPayload = {
        id: payload.id,
        email: payload.email,
        role: payload.role,
      };

      const accessToken = jwt.sign(tokenPayload, this.JWT_SECRET!, {
        expiresIn: TOKEN_CONFIG.ACCESS_TOKEN_EXPIRES,
        issuer: TOKEN_CONFIG.ISSUER,
        audience: TOKEN_CONFIG.AUDIENCE,
        subject: payload.id as string,
      } as jwt.SignOptions);

      const refreshToken = jwt.sign(tokenPayload, this.JWT_REFRESH_SECRET!, {
        expiresIn: TOKEN_CONFIG.REFRESH_TOKEN_EXPIRES,
        issuer: TOKEN_CONFIG.ISSUER,
        audience: TOKEN_CONFIG.AUDIENCE,
        subject: payload.id as string,
      } as jwt.SignOptions);

      return { accessToken, refreshToken };
    } catch (error) {
      logger.error('Token generation failed:', error);
      throw new AppError('Token generation failed', 500);
    }
  }

  /**
   * Set authentication cookies with proper security settings
   */
  private static setAuthCookies(
    res: Response,
    accessToken: string,
    refreshToken: string
  ): void {
    const isProduction = this.NODE_ENV === 'production';

    const baseCookieOptions: CookieConfig = {
      httpOnly: true,

      /*Dev Environment Settings*/
      //secure: false,
      //sameSite: 'lax',

      /*Prod Environment Settings*/
      secure: isProduction, // only set over HTTPS
      sameSite: 'none',

      maxAge: TOKEN_CONFIG.COOKIE_MAX_AGE,
      path: '/',
    };

    // Set access token cookie
    res.cookie('auth_token', accessToken, baseCookieOptions);

    // Set refresh token cookie with longer expiration and restricted path
    res.cookie('refresh_token', refreshToken, {
      ...baseCookieOptions,
      maxAge: TOKEN_CONFIG.REFRESH_COOKIE_MAX_AGE,
      path: '/api/v1/auth/refresh', // Restrict to refresh endpoint only
    });

    logger.debug('Authentication cookies set', {
      isProduction,
      accessTokenExpiry: new Date(
        Date.now() + TOKEN_CONFIG.COOKIE_MAX_AGE
      ).toISOString(),
      refreshTokenExpiry: new Date(
        Date.now() + TOKEN_CONFIG.REFRESH_COOKIE_MAX_AGE
      ).toISOString(),
    });
  }

  /**
   * Register a new user
   */
  static async register(
    userData: RegisterRequest
  ): Promise<AuthResult & { generatedPassword: string }> {
    try {
      // Generate secure password
      const generatedPassword = PasswordUtil.generateSecurePassword(12);

      // Add generated password to user data
      const userDataWithPassword = {
        ...userData,
        password: generatedPassword,
      };

      // Convert marginCentsPerLiter to string if present
      const userDataForCreate = {
        ...userDataWithPassword,
        marginCentsPerLiter:
          userDataWithPassword.marginCentsPerLiter != null
            ? userDataWithPassword.marginCentsPerLiter.toString()
            : undefined,
      };

      // Create user through UserService
      const user = await UserService.createUser(userDataForCreate);

      // Generate tokens
      const payload: Omit<TokenPayload, 'iat' | 'exp'> = {
        id: user.id,
        email: user.email,
        role: user.role,
      };

      const tokens = this.generateTokens(payload);

      logger.info('User registered successfully with generated password', {
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      return { user, tokens, generatedPassword };
    } catch (error) {
      logger.error('User registration failed:', {
        email: userData.email,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error;
    }
  }

  /**
   * Authenticate user login
   */
  static async login(credentials: LoginRequest): Promise<AuthResult> {
    const { email, password } = credentials;

    try {
      // Find user with password
      const user = await UserService.findUserByEmail(email, true);

      if (!user) {
        // Use generic message to prevent email enumeration
        throw new AuthenticationError('Invalid credentials');
      }

      if (!user.isActive) {
        throw new AuthenticationError(
          'Account is deactivated. Please contact support.'
        );
      }

      // Verify password - user here definitely has password since includePassword=true
      const userWithPassword = user as any; // We know it has password from includePassword=true
      const isValidPassword = await UserService.verifyPassword(
        password,
        userWithPassword.password
      );
      if (!isValidPassword) {
        // Log failed login attempt
        logger.warn('Failed login attempt', {
          email,
          ip: 'unknown', // This would be passed from controller
          timestamp: new Date().toISOString(),
        });

        throw new AuthenticationError('Invalid credentials');
      }

      // Update last login timestamp
      await UserService.updateLastLogin(user.id);

      // Generate tokens
      const payload: Omit<TokenPayload, 'iat' | 'exp'> = {
        id: user.id,
        email: user.email,
        role: user.role,
      };

      const tokens = this.generateTokens(payload);

      // Remove password from response
      const { password: _, ...userWithoutPassword } = userWithPassword;

      logger.info('User logged in successfully', {
        userId: user.id,
        email: user.email,
        lastLoginAt: new Date().toISOString(),
      });

      return {
        user: userWithoutPassword,
        tokens,
      };
    } catch (error) {
      console.log('Error:.....', error);
      if (error instanceof AuthenticationError) {
        throw error;
      }

      logger.error('Login process failed:', {
        email,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      throw new AppError('Login failed', 500);
    }
  }

  /**
   * Login with cookie setting
   */
  static async loginWithCookies(
    res: Response,
    credentials: LoginRequest
  ): Promise<AuthResult> {
    const result = await this.login(credentials);
    this.setAuthCookies(
      res,
      result.tokens.accessToken,
      result.tokens.refreshToken
    );
    return result;
  }

  /**
   * Refresh authentication tokens
   */
  static async refreshToken(refreshToken: string): Promise<RefreshResult> {
    try {
      if (!refreshToken) {
        throw new AuthenticationError('Refresh token is required');
      }

      // Verify refresh token
      const decoded = jwt.verify(refreshToken, this.JWT_REFRESH_SECRET!, {
        issuer: TOKEN_CONFIG.ISSUER,
        audience: TOKEN_CONFIG.AUDIENCE,
      }) as TokenPayload;

      // Verify user still exists and is active
      const user = await UserService.findUserById(decoded.id);
      if (!user || !user.isActive) {
        throw new AuthenticationError('User not found or account deactivated');
      }

      // Generate new tokens
      const payload: Omit<TokenPayload, 'iat' | 'exp'> = {
        id: user.id,
        email: user.email,
        role: user.role,
      };

      const tokens = this.generateTokens(payload);

      logger.info('Tokens refreshed successfully', {
        userId: user.id,
        email: user.email,
      });

      return { tokens };
    } catch (error) {
      logger.error('Token refresh failed:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        tokenProvided: !!refreshToken,
      });

      if (error instanceof jwt.TokenExpiredError) {
        throw new AuthenticationError(
          'Refresh token expired. Please log in again.'
        );
      } else if (error instanceof jwt.JsonWebTokenError) {
        throw new AuthenticationError(
          'Invalid refresh token. Please log in again.'
        );
      } else if (error instanceof AuthenticationError) {
        throw error;
      }

      throw new AuthenticationError('Token refresh failed');
    }
  }

  /**
   * Logout user and clear cookies
   */
  static logout(res: Response): { message: string } {
    const cookieOptions = {
      httpOnly: true,
      secure: this.NODE_ENV === 'production',
      sameSite: 'strict' as const,
      path: '/',
    };

    // Clear authentication cookies
    res.clearCookie('auth_token', cookieOptions);
    res.clearCookie('refresh_token', {
      ...cookieOptions,
      path: '/api/v1/auth/refresh',
    });

    logger.info('User logged out successfully');

    return { message: 'Logged out successfully' };
  }

  /**
   * Get current user information
   */
  static async getCurrentUser(userId: string): Promise<AuthenticatedUser> {
    try {
      const user = await UserService.findUserById(userId);

      if (!user) {
        throw new AuthenticationError('User not found');
      }

      if (!user.isActive) {
        throw new AuthenticationError('Account is deactivated');
      }

      return {
        id: user.id,
        email: user.email,
        role: user.role,
        emailVerifiedAt: user.emailVerifiedAt,
        businessName: user.businessName,
      };
    } catch (error) {
      logger.error('Get current user failed:', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (error instanceof AuthenticationError) {
        throw error;
      }

      throw new AppError('Failed to retrieve user information', 500);
    }
  }

  /**
   * Change user password
   */
  static async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    try {
      // Get user with password
      const userWithPassword = await UserService.findUserByEmail(
        (await UserService.findUserById(userId))!.email,
        true
      );

      if (!userWithPassword) {
        throw new AuthenticationError('User not found');
      }

      // Cast to get password property (we know it exists because includePassword=true)
      const userWithPwd = userWithPassword as any;

      // Verify current password
      const isValidPassword = await UserService.verifyPassword(
        currentPassword,
        userWithPwd.password
      );

      if (!isValidPassword) {
        throw new ValidationError('Current password is incorrect');
      }

      // Validate new password strength
      if (currentPassword === newPassword) {
        throw new ValidationError(
          'New password must be different from current password'
        );
      }

      // Update password
      await UserService.updateUser(userId, { password: newPassword });

      logger.info('Password changed successfully', {
        userId,
        email: userWithPassword.email,
      });
    } catch (error) {
      logger.error('Password change failed:', {
        userId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      if (
        error instanceof ValidationError ||
        error instanceof AuthenticationError
      ) {
        throw error;
      }

      throw new AppError('Password change failed', 500);
    }
  }

  /**
   * Verify JWT token
   */
  static verifyToken(token: string): TokenPayload {
    try {
      if (!token) {
        throw new AuthenticationError('Token is required');
      }

      return jwt.verify(token, this.JWT_SECRET!, {
        issuer: TOKEN_CONFIG.ISSUER,
        audience: TOKEN_CONFIG.AUDIENCE,
      }) as TokenPayload;
    } catch (error) {
      logger.debug('Token verification failed:', {
        error: error instanceof Error ? error.message : 'Unknown error',
        tokenProvided: !!token,
      });

      if (error instanceof jwt.TokenExpiredError) {
        throw new AuthenticationError('Token expired');
      } else if (error instanceof jwt.JsonWebTokenError) {
        throw new AuthenticationError('Invalid token');
      } else if (error instanceof AuthenticationError) {
        throw error;
      }

      throw new AuthenticationError('Token verification failed');
    }
  }

  /**
   * Validate token without throwing errors (for middleware)
   */
  static validateTokenSilently(token: string): TokenPayload | null {
    try {
      return this.verifyToken(token);
    } catch (error) {
      return null;
    }
  }

  /**
   * Generate password reset token (if needed in future)
   */
  static generatePasswordResetToken(userId: string): string {
    return jwt.sign({ userId, type: 'password-reset' }, this.JWT_SECRET!, {
      expiresIn: '1h',
      issuer: TOKEN_CONFIG.ISSUER,
      audience: TOKEN_CONFIG.AUDIENCE,
    });
  }

  /**
   * Generate email verification token (if needed in future)
   */
  static generateEmailVerificationToken(userId: string, email: string): string {
    return jwt.sign(
      { userId, email, type: 'email-verification' },
      this.JWT_SECRET!,
      {
        expiresIn: '24h',
        issuer: TOKEN_CONFIG.ISSUER,
        audience: TOKEN_CONFIG.AUDIENCE,
      }
    );
  }
}
