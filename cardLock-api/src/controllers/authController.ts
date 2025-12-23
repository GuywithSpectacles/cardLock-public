// Fix the imports at the top of your authController.ts file:

import { Request, Response, NextFunction } from 'express'; // Add Request import
import { AuthService } from '../services/authService/auth.service.js';
import { UserService } from '../services/userService/user.service.js';
import {
  AppError,
  ValidationError,
  catchAsync,
} from '../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../middleware/authenticator.js';
import {
  cardLockLoginSchema,
  ValidatedRequest,
} from '../middleware/validation.js';
import { logger } from '../config/logger.js';
import {
  RegisterRequest,
  LoginRequest,
  ChangePasswordRequest,
  RefreshTokenRequest,
  AuthResponse,
  CurrentUserResponse,
  RefreshTokenResponse,
  LogoutResponse,
  VerifyEmailResponse,
  AuthResult,
  TokenPayload,
} from '../types/auth.types.js';
import { emailService } from '../utils/emailUtil.js';
import { SoapIntegrationService } from '../services/soapService/soapService.js'; // Fix import path
import axios from 'axios';

import { parseString } from 'xml2js';
import { promisify } from 'util';
const parseXML = promisify(parseString);

export class AuthController {
  /**
   * @swagger
   * /auth/register:
   *   post:
   *     summary: Register a new user
   *     description: Create a new user account with email and password
   *     tags: [Authentication]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - email
   *               - password
   *             properties:
   *               email:
   *                 type: string
   *                 format: email
   *                 example: user@example.com
   *               password:
   *                 type: string
   *                 minLength: 6
   *                 example: securePassword123
   *               firstName:
   *                 type: string
   *                 minLength: 1
   *                 maxLength: 50
   *                 example: John
   *               lastName:
   *                 type: string
   *                 minLength: 1
   *                 maxLength: 50
   *                 example: Doe
   *               businessName:
   *                 type: string
   *                 maxLength: 100
   *                 example: "Acme Corp"
   *               address:
   *                 type: string
   *                 maxLength: 255
   *                 example: "123 Main St, City, State"
   *               website:
   *                 type: string
   *                 format: url
   *                 maxLength: 255
   *                 example: "https://example.com"
   *               noOfCards:
   *                 type: integer
   *                 minimum: 0
   *                 example: 10
   *               currentSuppliers:
   *                 type: string
   *                 maxLength: 255
   *                 example: "Shell, BP"
   *               phoneCall:
   *                 type: string
   *                 maxLength: 20
   *                 example: "+1234567890"
   *               contactNumber:
   *                 type: string
   *                 maxLength: 20
   *                 example: "+1234567890"
   *               stateProvince:
   *                 type: string
   *                 maxLength: 50
   *                 example: "California"
   *               marginCentsPerLiter:
   *                 type: number
   *                 minimum: 0
   *                 maximum: 999999.99
   *                 example: 5.50
   *               notes:
   *                 type: string
   *                 maxLength: 1000
   *                 example: "Additional information"
   *               metadata:
   *                 type: object
   *                 additionalProperties: true
   *                 description: Custom metadata fields
   *                 example: { "source": "web", "campaign": "summer2023" }
   *               signupDate:
   *                 type: string
   *                 format: date
   *                 example: "2023-10-01"
   *               isActive:
   *                 type: boolean
   *                 example: true
   *     responses:
   *       201:
   *         description: User registered successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/AuthResponse'
   *       400:
   *         $ref: '#/components/responses/ValidationError'
   *       409:
   *         description: Email already exists
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  static async register(
    req: ValidatedRequest<RegisterRequest>,
    res: Response<AuthResponse>,
    next: NextFunction
  ) {
    try {
      const userData = req.validatedBody;
      // Delegate registration logic to AuthService
      const result = await AuthService.register(userData);
      // Send welcome email with generated password
      await emailService.sendWelcomeEmailWithPassword(
        result.user.email,
        result.user.businessName || 'User',
        result.generatedPassword
      );
      logger.info('User registered successfully', {
        userId: result.user.id,
        email: result.user.email,
        role: result.user.role,
      });
      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: { user: result.user, tokens: result.tokens },
      });
    } catch (error) {
      logger.error('User registration failed:', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      next(error);
    }
  }

  /**
   * @swagger
   * /auth/login:
   *   post:
   *     summary: Login user
   *     description: Authenticate user with email and password, returns tokens and sets HTTP-only cookies
   *     tags: [Authentication]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - email
   *               - password
   *             properties:
   *               email:
   *                 type: string
   *                 format: email
   *                 example: user@example.com
   *               password:
   *                 type: string
   *                 example: securePassword123
   *     responses:
   *       200:
   *         description: Login successful
   *         headers:
   *           Set-Cookie:
   *             description: HTTP-only authentication cookies
   *             schema:
   *               type: string
   *               example: auth_token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...; HttpOnly; Secure; SameSite=None
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/AuthResponse'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       400:
   *         $ref: '#/components/responses/ValidationError'
   *       429:
   *         description: Too many login attempts
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  static login = catchAsync(
    async (
      req: ValidatedRequest<LoginRequest>,
      res: Response<AuthResponse>,
      next: NextFunction
    ) => {
      const validatedData = req.validatedBody;

      const result = await AuthService.loginWithCookies(res, validatedData);

      logger.info('User logged in', {
        userId: result.user.id,
        email: validatedData.email,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
      });

      res.status(200).json({
        success: true,
        message: 'Login successful',
        data: result,
      });
    }
  );

  /**
   * @swagger
   * /auth/refresh:
   *   post:
   *     summary: Refresh access token
   *     description: Generate new access token using refresh token from cookie or request body
   *     tags: [Authentication]
   *     requestBody:
   *       required: false
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               refreshToken:
   *                 type: string
   *                 description: Refresh token (optional if provided via cookie)
   *                 example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   *     responses:
   *       200:
   *         description: Token refreshed successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/RefreshTokenResponse'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       400:
   *         $ref: '#/components/responses/ValidationError'
   *       429:
   *         description: Too many refresh attempts
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  static refreshToken = catchAsync(
    async (
      req: ValidatedRequest<RefreshTokenRequest>,
      res: Response<RefreshTokenResponse>,
      next: NextFunction
    ) => {
      const { refreshToken } = req.validatedBody || {};
      const cookieRefreshToken = req.cookies?.refresh_token;

      const token = refreshToken || cookieRefreshToken;

      if (!token) {
        throw new ValidationError('Refresh token required');
      }

      const result = await AuthService.refreshToken(token);

      logger.info('Token refreshed', {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        source: refreshToken ? 'body' : 'cookie',
      });

      res.status(200).json({
        success: true,
        message: 'Token refreshed successfully',
        data: result,
      });
    }
  );

  /**
   * @swagger
   * /auth/logout:
   *   post:
   *     summary: Logout user
   *     description: Invalidate user session and clear authentication cookies
   *     tags: [Authentication]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     responses:
   *       200:
   *         description: Logout successful
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/LogoutResponse'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   */
  static logout = catchAsync(
    async (
      req: AuthenticatedRequest,
      res: Response<LogoutResponse>,
      next: NextFunction
    ) => {
      const result = AuthService.logout(res);

      logger.info('User logged out', {
        userId: req.user?.id,
        email: req.user?.email,
        ip: req.ip,
      });

      res.status(200).json({
        success: true,
        message: result.message,
      });
    }
  );

  /**
   * @swagger
   * /auth/me:
   *   get:
   *     summary: Get current user profile
   *     description: Retrieve the authenticated user's profile information
   *     tags: [Authentication]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     responses:
   *       200:
   *         description: Current user data
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/CurrentUserResponse'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   */
  static getCurrentUser = catchAsync(
    async (
      req: AuthenticatedRequest,
      res: Response<CurrentUserResponse>,
      next: NextFunction
    ) => {
      if (!req.user) {
        throw new AppError('User context not found', 401);
      }
      //const user = await AuthService.getCurrentUser(req.user.id);

      // Get full user details
      const fullUser = await UserService.findUserById(req.user.id);

      if (!fullUser) {
        throw new AppError('User not found', 404);
      }

      res.status(200).json({
        success: true,
        data: { user: fullUser },
      });
    }
  );

  /**
   * @swagger
   * /auth/change-password:
   *   post:
   *     summary: Change user password
   *     description: Change the authenticated user's password with current password verification
   *     tags: [Authentication]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - currentPassword
   *               - newPassword
   *             properties:
   *               currentPassword:
   *                 type: string
   *                 description: Current password for verification
   *                 example: currentPassword123
   *               newPassword:
   *                 type: string
   *                 minLength: 6
   *                 description: New password (minimum 6 characters)
   *                 example: newSecurePassword123
   *     responses:
   *       200:
   *         description: Password changed successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/SuccessResponse'
   *       400:
   *         $ref: '#/components/responses/ValidationError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       429:
   *         description: Too many password change attempts
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  static changePassword = catchAsync(
    async (
      req: AuthenticatedRequest & ValidatedRequest<ChangePasswordRequest>,
      res: Response,
      next: NextFunction
    ) => {
      if (!req.user) {
        throw new AppError('User context not found', 401);
      }

      const validatedData = req.validatedBody;

      await AuthService.changePassword(
        req.user.id,
        validatedData.currentPassword,
        validatedData.newPassword
      );

      logger.info('Password changed', {
        userId: req.user.id,
        email: req.user.email,
        ip: req.ip,
      });

      res.status(200).json({
        success: true,
        message: 'Password changed successfully',
      });
    }
  );

  /**
   * @swagger
   * /auth/verify-email/{userId}:
   *   post:
   *     summary: Verify user email (admin only)
   *     description: Admin endpoint to manually verify a user's email address
   *     tags: [Authentication]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     parameters:
   *       - name: userId
   *         in: path
   *         required: true
   *         description: ID of the user whose email should be verified
   *         schema:
   *           type: string
   *           format: uuid
   *           example: 123e4567-e89b-12d3-a456-426655440000
   *     responses:
   *       200:
   *         description: Email verified successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/VerifyEmailResponse'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         $ref: '#/components/responses/ForbiddenError'
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   */
  static verifyEmail = catchAsync(
    async (
      req: AuthenticatedRequest & ValidatedRequest<any, { userId: string }>,
      res: Response<VerifyEmailResponse>,
      next: NextFunction
    ) => {
      if (!req.user) {
        throw new AppError('User context not found', 401);
      }

      // Only admins can verify emails for other users
      if (req.user.role !== 'admin') {
        throw new AppError('Admin privileges required', 403);
      }

      const { userId } = req.validatedParams;

      const user = await UserService.verifyEmail(userId);

      logger.info('Email verified by admin', {
        adminId: req.user.id,
        adminEmail: req.user.email,
        targetUserId: userId,
        targetUserEmail: user.email,
        ip: req.ip,
      });

      res.status(200).json({
        success: true,
        message: 'Email verified successfully',
        data: { user },
      });
    }
  );

  /**
   * @swagger
   * /auth/verify-my-email:
   *   post:
   *     summary: Self-verify email
   *     description: Verify your own email address using a verification token
   *     tags: [Authentication]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - verificationToken
   *             properties:
   *               verificationToken:
   *                 type: string
   *                 description: Email verification token sent to user's email
   *                 example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
   *     responses:
   *       200:
   *         description: Email verified successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/VerifyEmailResponse'
   *       400:
   *         $ref: '#/components/responses/ValidationError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   */
  static verifySelfEmail = catchAsync(
    async (
      req: AuthenticatedRequest,
      res: Response<VerifyEmailResponse>,
      next: NextFunction
    ) => {
      if (!req.user) {
        throw new AppError('User context not found', 401);
      }

      // This would be implemented when email verification tokens are added
      const { verificationToken } = req.body;

      if (!verificationToken) {
        throw new ValidationError('Verification token is required');
      }

      // TODO: Implement token verification logic
      // For now, just verify the current user's email
      const user = await UserService.verifyEmail(req.user.id);

      logger.info('Email self-verified', {
        userId: req.user.id,
        email: req.user.email,
        ip: req.ip,
      });

      res.status(200).json({
        success: true,
        message: 'Email verified successfully',
        data: { user },
      });
    }
  );

  /**
   * @swagger
   * /auth/health:
   *   get:
   *     summary: Auth service health check
   *     description: Check the health status of the authentication service
   *     tags: [Authentication]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *       - {}
   *     responses:
   *       200:
   *         description: Service is healthy
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                   example: true
   *                 message:
   *                   type: string
   *                   example: Auth service is healthy
   *                 data:
   *                   type: object
   *                   properties:
   *                     timestamp:
   *                       type: string
   *                       format: date-time
   *                       example: 2023-12-01T10:00:00Z
   *                     uptime:
   *                       type: number
   *                       description: Server uptime in seconds
   *                       example: 3600
   *                     authenticated:
   *                       type: boolean
   *                       description: Whether the request is authenticated
   *                       example: true
   *                     user:
   *                       type: object
   *                       nullable: true
   *                       properties:
   *                         id:
   *                           type: string
   *                           format: uuid
   *                         role:
   *                           type: string
   *                           enum: [admin, user]
   */
  static healthCheck = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      res.status(200).json({
        success: true,
        message: 'Auth service is healthy',
        data: {
          timestamp: new Date().toISOString(),
          uptime: process.uptime(),
          authenticated: !!req.user,
          user: req.user
            ? {
                id: req.user.id,
                role: req.user.role,
              }
            : null,
        },
      });
    }
  );

  /**
   * @swagger
   * /auth/cardlock/login:
   *   post:
   *     summary: Login to Card Lock SOAP system with session management
   *     description: Authenticate with the external Card Lock SOAP service and maintain session
   *     tags: [Card Lock Integration]
   *     requestBody:
   *       required: false
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               forceRefresh:
   *                 type: boolean
   *                 description: Force a new login even if session is valid
   *                 example: false
   *     responses:
   *       200:
   *         description: Card Lock login successful or existing session valid
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                   example: true
   *                 data:
   *                   type: object
   *                   properties:
   *                     clientId:
   *                       type: string
   *                       example: "STYNDALL..."
   *                     message:
   *                       type: string
   *                       example: "Using existing valid session"
   *                     session:
   *                       type: object
   *                       properties:
   *                         isLoggedIn:
   *                           type: boolean
   *                         loginTime:
   *                           type: string
   *                           format: date-time
   *                         expiresAt:
   *                           type: string
   *                           format: date-time
   *                         timeUntilExpiry:
   *                           type: number
   *       401:
   *         description: Authentication failed
   *       502:
   *         description: External service error
   *       503:
   *         description: Service unavailable
   */
  static cardLockLogin = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { forceRefresh = false } = req.body || {};

      logger.info('Card Lock login request', { forceRefresh });

      try {
        let clientId: string;
        let message: string;

        if (forceRefresh) {
          // Force fresh login
          logger.info('Forcing fresh WEX login');
          SoapIntegrationService.invalidateSession();
          clientId = await SoapIntegrationService.getValidSession();
          message = 'Fresh login completed';
        } else {
          // Use existing session or login if needed
          clientId = await SoapIntegrationService.getValidSession();
          const sessionStatus = SoapIntegrationService.getSessionStatus();
          message = sessionStatus.isLoggedIn
            ? 'Using existing valid session'
            : 'New login completed';
        }

        const sessionStatus = SoapIntegrationService.getSessionStatus();

        logger.info('Card Lock login successful', {
          clientId: clientId.substring(0, 10) + '...',
          sessionStatus: sessionStatus.isLoggedIn,
        });

        res.status(200).json({
          success: true,
          data: {
            clientId: clientId.substring(0, 10) + '...', // Partial clientId for security
            message,
            session: sessionStatus,
          },
        });
      } catch (error) {
        logger.error('Card Lock login failed:', {
          error: error instanceof Error ? error.message : 'Unknown error',
          forceRefresh,
        });

        if (error instanceof AppError) {
          return res.status(error.statusCode).json({
            success: false,
            error: {
              message: error.message,
              code: 'WEX_LOGIN_ERROR',
            },
          });
        }

        res.status(503).json({
          success: false,
          error: {
            message: 'WEX service temporarily unavailable',
            code: 'SERVICE_UNAVAILABLE',
          },
        });
      }
    }
  );

  /**
   * @swagger
   * /auth/cardlock/status:
   *   get:
   *     summary: Check Card Lock service and session status
   *     description: Test connectivity to the Card Lock SOAP service and current session status
   *     tags: [Card Lock Integration]
   *     responses:
   *       200:
   *         description: Service status retrieved
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                 data:
   *                   type: object
   *                   properties:
   *                     serviceStatus:
   *                       type: string
   *                       enum: [online, offline]
   *                     message:
   *                       type: string
   *                     session:
   *                       type: object
   *                       properties:
   *                         isLoggedIn:
   *                           type: boolean
   *                         loginTime:
   *                           type: string
   *                           format: date-time
   *                         expiresAt:
   *                           type: string
   *                           format: date-time
   *                         timeUntilExpiry:
   *                           type: number
   *                     timestamp:
   *                       type: string
   *                       format: date-time
   */
  static cardLockStatus = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const connectionTest = await SoapIntegrationService.testConnection();
        const sessionStatus = SoapIntegrationService.getSessionStatus();

        res.status(200).json({
          success: true,
          data: {
            serviceStatus: connectionTest.success ? 'online' : 'offline',
            message: connectionTest.message,
            session: sessionStatus,
            timestamp: new Date().toISOString(),
          },
        });
      } catch (error) {
        logger.error('Card Lock status check failed:', {
          error: error instanceof Error ? error.message : 'Unknown error',
        });

        res.status(200).json({
          success: true,
          data: {
            serviceStatus: 'offline',
            message: 'Status check failed',
            session: SoapIntegrationService.getSessionStatus(),
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  );

  /**
   * @swagger
   * /auth/cardlock/session/refresh:
   *   post:
   *     summary: Refresh WEX session
   *     description: Proactively refresh the WEX session before it expires
   *     tags: [Card Lock Integration]
   *     responses:
   *       200:
   *         description: Session refresh completed
   */
  static cardLockRefreshSession = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      logger.info('Manual WEX session refresh requested');

      try {
        await SoapIntegrationService.refreshSessionIfNeeded();
        const sessionStatus = SoapIntegrationService.getSessionStatus();

        res.status(200).json({
          success: true,
          data: {
            message: 'Session refresh completed',
            session: sessionStatus,
          },
        });
      } catch (error) {
        logger.error('Manual session refresh failed:', {
          error: error instanceof Error ? error.message : 'Unknown error',
        });

        res.status(500).json({
          success: false,
          error: {
            message: 'Session refresh failed',
            code: 'REFRESH_ERROR',
          },
        });
      }
    }
  );

  /**
   * @swagger
   * /auth/cardlock/logout:
   *   post:
   *     summary: Logout from Card Lock system
   *     description: Invalidate the current Card Lock session
   *     tags: [Card Lock Integration]
   *     responses:
   *       200:
   *         description: Logout successful
   */
  static cardLockLogout = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      logger.info('Card Lock logout requested');

      // Invalidate the current session
      SoapIntegrationService.invalidateSession();

      res.status(200).json({
        success: true,
        data: {
          message: 'WEX session invalidated successfully',
          timestamp: new Date().toISOString(),
        },
      });
    }
  );

  /**
   * Execute any WEX operation with automatic session management
   * This is a helper method for future WEX operations
   */
  static executeWexOperation = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { operation, params } = req.body;

      if (!operation) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Operation name is required',
            code: 'VALIDATION_ERROR',
          },
        });
      }

      try {
        // Example of using session management for any WEX operation
        const result = await SoapIntegrationService.executeWithValidSession(
          async (clientId) => {
            // Here you would implement the actual SOAP operation
            logger.info(`Executing WEX operation: ${operation}`, {
              clientId: clientId.substring(0, 10) + '...',
              params,
            });

            // Placeholder for actual SOAP call
            return {
              operation,
              clientId: clientId.substring(0, 10) + '...',
              result: 'Operation completed successfully',
              timestamp: new Date().toISOString(),
            };
          },
          `WEX ${operation} operation`
        );

        res.status(200).json({
          success: true,
          data: result,
        });
      } catch (error) {
        logger.error(`WEX operation ${operation} failed:`, {
          error: error instanceof Error ? error.message : 'Unknown error',
          operation,
          params,
        });

        if (error instanceof AppError) {
          return res.status(error.statusCode).json({
            success: false,
            error: {
              message: error.message,
              code: 'WEX_OPERATION_ERROR',
            },
          });
        }

        res.status(500).json({
          success: false,
          error: {
            message: 'WEX operation failed',
            code: 'INTERNAL_ERROR',
          },
        });
      }
    }
  );

  // Add this method to your AuthController for debugging

  /**
   * Debug endpoint to test SOAP parsing
   */
  static debugSoapLogin = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const credentials = {
          user: process.env.WEX_USER || 'styndall',
          password: process.env.WEX_PASSWORD || 'Signature2028',
        };

        console.log('=== DEBUG SOAP LOGIN ===');
        console.log('Credentials:', {
          user: credentials.user,
          password: '***',
        });

        // Create SOAP envelope
        const soapEnvelope = `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:com="http://com.tch.cards.service">
  <soapenv:Header/>
  <soapenv:Body>
    <com:login>
      <user>${credentials.user}</user>
      <password>${credentials.password}</password>
    </com:login>
  </soapenv:Body>
</soapenv:Envelope>`;

        console.log('SOAP Envelope:', soapEnvelope);

        const endpoint =
          process.env.SOAP_ENDPOINT ||
          'https://ws.efsllc.com/axis2/services/CardManagementWS/';
        console.log('SOAP Endpoint:', endpoint);

        // Make SOAP call
        const response = await axios.post(endpoint, soapEnvelope, {
          headers: {
            'Content-Type': 'text/xml; charset=utf-8',
            SOAPAction: '""',
            Accept: 'text/xml',
            'User-Agent': 'Node.js SOAP Client',
          },
          timeout: 30000,
          validateStatus: (status) => status < 500,
        });

        console.log('Response Status:', response.status);
        console.log('Response Headers:', response.headers);
        console.log('Response Data Type:', typeof response.data);
        console.log(
          'Response Data Length:',
          typeof response.data === 'string' ? response.data.length : 'N/A'
        );
        console.log('Raw Response Data:', response.data);

        if (response.status >= 400) {
          return res.status(response.status).json({
            success: false,
            error: 'HTTP Error',
            status: response.status,
            statusText: response.statusText,
            data: response.data,
          });
        }

        // Try to parse XML
        let parsed: { [key: string]: any } | null = null;

        try {
          parsed = (await parseXML(response.data)) as { [key: string]: any };
          console.log('XML Parsing successful');
          console.log('Parsed Structure:', JSON.stringify(parsed, null, 2));
        } catch (xmlError) {
          console.log('XML Parsing failed:', xmlError);
          return res.status(500).json({
            success: false,
            error: 'XML Parsing Failed',
            xmlError:
              xmlError instanceof Error
                ? xmlError.message
                : 'Unknown XML error',
            rawResponse: response.data,
          });
        }

        if (!parsed) {
          // Handle the case where parsing failed
          return;
        }

        // Navigate through structure
        const envelope =
          parsed['soap:Envelope'] ||
          parsed['soapenv:Envelope'] ||
          parsed.Envelope;
        console.log('Envelope found:', !!envelope);
        console.log(
          'Envelope keys:',
          envelope ? Object.keys(envelope) : 'No envelope'
        );

        const body = envelope
          ? envelope['soap:Body'] || envelope['soapenv:Body'] || envelope.Body
          : null;
        console.log('Body found:', !!body, 'Is array:', Array.isArray(body));
        console.log('Body:', body);

        const bodyContent = Array.isArray(body) ? body[0] : body;
        console.log('Body Content:', bodyContent);
        console.log(
          'Body Content keys:',
          bodyContent ? Object.keys(bodyContent) : 'No body content'
        );

        // Look for login response
        const possibleKeys = [
          'ns5:loginResponse',
          'loginResponse',
          'LoginResponse',
          'authenticateResponse',
          'AuthenticateResponse',
          'ns:loginResponse',
          'com:loginResponse',
          'card:loginResponse',
          'ns2:loginResponse',
          'tns:loginResponse',
        ];

        let foundLoginResponse = null;
        let foundKey = null;

        for (const key of possibleKeys) {
          if (bodyContent && bodyContent[key]) {
            foundLoginResponse = bodyContent[key];
            foundKey = key;
            break;
          }
        }

        console.log('Login response found with key:', foundKey);
        console.log('Login response:', foundLoginResponse);

        if (foundLoginResponse) {
          const responseData = Array.isArray(foundLoginResponse)
            ? foundLoginResponse[0]
            : foundLoginResponse;
          console.log('Response data:', responseData);

          const clientId =
            responseData?.result ||
            responseData?.clientId ||
            responseData?.['return'];
          console.log('Client ID:', clientId);

          return res.status(200).json({
            success: true,
            data: {
              status: response.status,
              parsedSuccessfully: true,
              foundKey,
              loginResponse: foundLoginResponse,
              responseData,
              clientId,
              fullParsed: parsed,
            },
          });
        }

        return res.status(200).json({
          success: false,
          error: 'No login response found',
          data: {
            status: response.status,
            parsedSuccessfully: true,
            bodyContentKeys: bodyContent ? Object.keys(bodyContent) : [],
            bodyContent,
            fullParsed: parsed,
          },
        });
      } catch (error) {
        console.log('Debug endpoint error:', error);

        return res.status(500).json({
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined,
        });
      }
    }
  );
}
