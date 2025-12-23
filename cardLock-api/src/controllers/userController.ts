// src/controllers/userController.ts
import { Request, Response, NextFunction } from 'express';
import { UserService } from '../services/userService/user.service.js';
import { AppError } from '../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../middleware/authenticator.js';
import { logger } from '../config/logger.js';
import { z } from 'zod';

export class UserController {
  /**
   * @swagger
   * /users:
   *   get:
   *     summary: Get all users (admin only)
   *     description: Retrieve a list of all users in the system. Admin access required.
   *     tags:
   *       - User Management
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     parameters:
   *       - in: query
   *         name: role
   *         required: false
   *         description: Filter users by role
   *         schema:
   *           type: string
   *           enum:
   *             - admin
   *             - user
   *           example: user
   *       - in: query
   *         name: active
   *         required: false
   *         description: Filter users by active status
   *         schema:
   *           type: boolean
   *           example: true
   *     responses:
   *       200:
   *         description: List of users retrieved successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/UsersListResponse'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         $ref: '#/components/responses/ForbiddenError'
   */
  static async getUsers(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { role } = req.query;

      let users;
      if (role && (role === 'admin' || role === 'user')) {
        users = await UserService.getUsersByRole(role as 'admin' | 'user');
      } else {
        // For now, get all users - in production, implement pagination
        const adminUsers = await UserService.getUsersByRole('admin');
        const regularUsers = await UserService.getUsersByRole('user');
        users = [...adminUsers, ...regularUsers];
      }

      res.status(200).json({
        success: true,
        data: {
          users,
          count: users.length,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /users/{id}:
   *   get:
   *     summary: Get user by ID
   *     description: Retrieve user information by ID. Users can only view their own profile unless they are admin.
   *     tags: [User Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     parameters:
   *       - $ref: '#/components/parameters/userId'
   *     responses:
   *       200:
   *         description: User data retrieved successfully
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
   *                     user:
   *                       $ref: '#/components/schemas/User'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         $ref: '#/components/responses/ForbiddenError'
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   */
  static async getUserById(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { id } = req.params;

      if (!id) {
        return next(new AppError('User ID is required', 400));
      }

      // Users can only view their own profile unless they're admin
      if (req.user!.role !== 'admin' && req.user!.id !== id) {
        return next(new AppError('Insufficient permissions', 403));
      }

      const user = await UserService.findUserById(id);
      if (!user) {
        return next(new AppError('User not found', 404));
      }

      res.status(200).json({
        success: true,
        data: { user },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /users/{id}:
   *   put:
   *     summary: Update user
   *     description: Update user information. Users can update their own profile (limited fields). Admins can update any user.
   *     tags: [User Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     parameters:
   *       - $ref: '#/components/parameters/userId'
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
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
   *               email:
   *                 type: string
   *                 format: email
   *                 example: newemail@example.com
   *               role:
   *                 type: string
   *                 enum: [admin, user]
   *                 description: Only admins can change roles
   *                 example: user
   *               businessName:
   *                 type: string
   *                 maxLength: 100
   *                 example: Business Name
   *               address:
   *                 type: string
   *                 example: Address
   *               website:
   *                 type: string
   *                 example: https://example.com
   *               noOfCards:
   *                 type: integer
   *                 example: 10
   *               noOfLocks:
   *                 type: integer
   *                 example: 5
   *               currentSuppliers:
   *                 type: string
   *                 example: Supplier 1, Supplier 2
   *               phoneCall:
   *                 type: string
   *                 example: 123-456-7890
   *               contactNumber:
   *                 type: string
   *                 example: 123-456-7890
   *               stateProvince:
   *                 type: string
   *                 example: New York
   *               marginCentsPerLiter:
   *                 type: integer
   *                 example: 100
   *               notes:
   *                 type: string
   *                 maxLength: 1000
   *                 example: Some notes about the user
   *               metadata:
   *                 type: object
   *                 properties:
   *                   # key-value pairs, max 50 keys
   *                 example: { "key1": "value1", "key2": 123, "key3": true }
   *               signupDate:
   *                 type: string
   *                 format: date
   *                 example: 2023-12-01
   *               isActive:
   *                 type: boolean
   *                 description: Only admins can change active status
   *                 example: true
   *     responses:
   *       200:
   *         description: User updated successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/UserResponse'
   *       400:
   *         $ref: '#/components/responses/ValidationError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         $ref: '#/components/responses/ForbiddenError'
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   *       409:
   *         description: Email already exists
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   *       429:
   *         description: Too many update attempts
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  static async updateUser(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      if (!id) {
        return next(new AppError('User ID is required', 400));
      }

      // Users can only update their own profile (limited fields)
      // Admins can update any user with any field
      if (req.user!.role !== 'admin') {
        if (req.user!.id !== id) {
          return next(new AppError('Insufficient permissions', 403));
        }

        // Regular users can't change role or isActive
        if (
          updateData.role !== undefined ||
          updateData.isActive !== undefined
        ) {
          return next(
            new AppError(
              'Insufficient permissions to modify role or active status',
              403
            )
          );
        }
      }

      const user = await UserService.updateUser(id, updateData);

      logger.info(`User updated: ${user.email} by ${req.user!.email}`);

      res.status(200).json({
        success: true,
        message: 'User updated successfully',
        data: { user },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return next(
          new AppError(
            `Validation error: ${error.issues.map((issue) => issue.message).join(', ')}`,
            400
          )
        );
      }
      next(error);
    }
  }

  /**
   * @swagger
   * /users/{id}:
   *   delete:
   *     summary: Delete user (admin only)
   *     description: Permanently delete a user from the system. Admin access required. Cannot delete own account.
   *     tags: [User Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     parameters:
   *       - $ref: '#/components/parameters/userId'
   *     responses:
   *       200:
   *         description: User deleted successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/SuccessResponse'
   *       400:
   *         description: Cannot delete own account
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         $ref: '#/components/responses/ForbiddenError'
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   *       429:
   *         description: Too many deletion attempts
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  static async deleteUser(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { id } = req.params;

      if (!id) {
        return next(new AppError('User ID is required', 400));
      }

      // Prevent self-deletion
      if (req.user!.id === id) {
        return next(new AppError('Cannot delete your own account', 400));
      }

      await UserService.deleteUser(id);

      logger.info(`User deleted: ${id} by ${req.user!.email}`);

      res.status(200).json({
        success: true,
        message: 'User deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /users/{id}/activate:
   *   post:
   *     summary: Activate user (admin only)
   *     description: Activate a deactivated user account. Admin access required.
   *     tags: [User Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     parameters:
   *       - $ref: '#/components/parameters/userId'
   *     responses:
   *       200:
   *         description: User activated successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/UserResponse'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         $ref: '#/components/responses/ForbiddenError'
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   *       429:
   *         description: Too many activation attempts
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  static async activateUser(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { id } = req.params;

      if (!id) {
        return next(new AppError('User ID is required', 400));
      }

      const user = await UserService.activateUser(id);

      logger.info(`User activated: ${user.email} by ${req.user!.email}`);

      res.status(200).json({
        success: true,
        message: 'User activated successfully',
        data: { user },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /users/{id}/deactivate:
   *   post:
   *     summary: Deactivate user (admin only)
   *     description: Deactivate a user account. Admin access required. Cannot deactivate own account.
   *     tags: [User Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     parameters:
   *       - $ref: '#/components/parameters/userId'
   *     responses:
   *       200:
   *         description: User deactivated successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/UserResponse'
   *       400:
   *         description: Cannot deactivate own account
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         $ref: '#/components/responses/ForbiddenError'
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   *       429:
   *         description: Too many deactivation attempts
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  static async deactivateUser(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { id } = req.params;

      if (!id) {
        return next(new AppError('User ID is required', 400));
      }

      // Prevent self-deactivation
      if (req.user!.id === id) {
        return next(new AppError('Cannot deactivate your own account', 400));
      }

      const user = await UserService.deactivateUser(id);

      logger.info(`User deactivated: ${user.email} by ${req.user!.email}`);

      res.status(200).json({
        success: true,
        message: 'User deactivated successfully',
        data: { user },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /users/me:
   *   get:
   *     summary: Get my profile
   *     description: Get the authenticated user's own profile information
   *     tags: [User Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     responses:
   *       200:
   *         description: User profile retrieved successfully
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
   *                     user:
   *                       $ref: '#/components/schemas/User'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   */
  static async getMyProfile(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return next(new AppError('User not authenticated', 401));
      }
      const user = await UserService.findUserById(userId);
      if (!user) {
        return next(new AppError('User not found', 404));
      }
      res.status(200).json({ success: true, data: { user } });
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /users/me:
   *   put:
   *     summary: Update my profile
   *     description: Update the authenticated user's own profile information
   *     tags: [User Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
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
   *               email:
   *                 type: string
   *                 format: email
   *                 example: newemail@example.com
   *     responses:
   *       200:
   *         description: Profile updated successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/UserResponse'
   *       400:
   *         $ref: '#/components/responses/ValidationError'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         description: Cannot change role or activation status
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   *       429:
   *         description: Too many update attempts
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  static async updateMyProfile(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return next(new AppError('User not authenticated', 401));
      }
      const updateData = req.body;
      // Prevent changing role or isActive
      if (updateData.role !== undefined || updateData.isActive !== undefined) {
        return next(
          new AppError('Cannot change role or activation status', 403)
        );
      }
      const user = await UserService.updateUser(userId, updateData);
      res
        .status(200)
        .json({ success: true, message: 'Profile updated', data: { user } });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return next(
          new AppError(
            `Validation error: ${error.issues.map((issue) => issue.message).join(', ')}`,
            400
          )
        );
      }
      next(error);
    }
  }

  /**
   * @swagger
   * /users/me:
   *   delete:
   *     summary: Delete my account
   *     description: Permanently delete the authenticated user's own account
   *     tags: [User Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     responses:
   *       200:
   *         description: Account deleted successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/SuccessResponse'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       429:
   *         description: Too many deletion attempts
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  static async deleteMyAccount(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return next(new AppError('User not authenticated', 401));
      }
      await UserService.deleteUser(userId);
      res.status(200).json({ success: true, message: 'Account deleted' });
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /users/{id}/reset-password:
   *   post:
   *     summary: Reset user password (admin only)
   *     description: Generate and set a new random password for a user. Admin access required.
   *     tags: [User Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     parameters:
   *       - $ref: '#/components/parameters/userId'
   *     responses:
   *       200:
   *         description: Password reset successfully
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
   *                   example: Password reset
   *                 data:
   *                   type: object
   *                   properties:
   *                     newPassword:
   *                       type: string
   *                       description: The new generated password
   *                       example: abc123xyz
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         $ref: '#/components/responses/ForbiddenError'
   *       404:
   *         $ref: '#/components/responses/NotFoundError'
   *       429:
   *         description: Too many reset attempts
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  static async resetUserPassword(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { id } = req.params;
      if (!id) {
        return next(new AppError('User ID is required', 400));
      }
      // Only admin can reset password
      if (req.user?.role !== 'admin') {
        return next(new AppError('Insufficient permissions', 403));
      }
      // Generate a random password (for demonstration)
      const newPassword = Math.random().toString(36).slice(-8);
      await UserService.updateUser(id, { password: newPassword });
      res.status(200).json({
        success: true,
        message: 'Password reset',
        data: { newPassword },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /users/{id}/verify-email:
   *   post:
   *     summary: Verify user email (admin only)
   *     description: Manually verify a user's email address. Admin access required.
   *     tags: [User Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     parameters:
   *       - $ref: '#/components/parameters/userId'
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
   *       429:
   *         description: Too many verification attempts
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   */
  static async verifyUserEmail(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const { id } = req.params;
      if (!id) {
        return next(new AppError('User ID is required', 400));
      }
      // Only admin can verify email
      if (req.user?.role !== 'admin') {
        return next(new AppError('Insufficient permissions', 403));
      }
      const user = await UserService.verifyEmail(id);
      res
        .status(200)
        .json({ success: true, message: 'Email verified', data: { user } });
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /users/health:
   *   get:
   *     summary: User service health check
   *     description: Check the health status of the user management service
   *     tags: [User Management]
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
   *                 status:
   *                   type: string
   *                   example: OK
   *                 timestamp:
   *                   type: string
   *                   format: date-time
   *                   example: 2023-12-01T10:00:00Z
   *                 service:
   *                   type: string
   *                   example: User Service
   *                 version:
   *                   type: string
   *                   example: 1.0.0
   */
  static async healthCheck(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      res.status(200).json({
        success: true,
        status: 'OK',
        timestamp: new Date().toISOString(),
        service: 'User Service',
        version: '1.0.0',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /users/stats:
   *   get:
   *     summary: Get user statistics (admin only)
   *     description: Get statistical overview of users. Admin access required.
   *     tags: [User Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     responses:
   *       200:
   *         description: User statistics retrieved successfully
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
   *                     total:
   *                       type: number
   *                     byRole:
   *                       type: object
   *                       properties:
   *                         admin:
   *                           type: number
   *                         user:
   *                           type: number
   *                     byStatus:
   *                       type: object
   *                       properties:
   *                         active:
   *                           type: number
   *                         inactive:
   *                           type: number
   *                     emailVerified:
   *                       type: number
   *                     recentSignups:
   *                       type: number
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         $ref: '#/components/responses/ForbiddenError'
   */
  static async getUserStats(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const stats = await UserService.getUserStatistics();

      res.status(200).json({
        success: true,
        data: stats,
        generatedAt: new Date().toISOString(),
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * @swagger
   * /users/paginated:
   *   get:
   *     summary: Get users with pagination (admin only)
   *     description: Retrieve a paginated list of users with filtering and sorting options. Admin access required.
   *     tags: [User Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     parameters:
   *       - in: query
   *         name: page
   *         required: false
   *         description: Page number (starting from 1)
   *         schema:
   *           type: integer
   *           minimum: 1
   *           default: 1
   *           example: 1
   *       - in: query
   *         name: limit
   *         required: false
   *         description: Number of users per page
   *         schema:
   *           type: integer
   *           minimum: 1
   *           maximum: 100
   *           default: 10
   *           example: 10
   *       - in: query
   *         name: role
   *         required: false
   *         description: Filter users by role
   *         schema:
   *           type: string
   *           enum: [admin, user]
   *           example: user
   *       - in: query
   *         name: active
   *         required: false
   *         description: Filter users by active status
   *         schema:
   *           type: boolean
   *           example: true
   *       - in: query
   *         name: search
   *         required: false
   *         description: Search users by name, email, or business name
   *         schema:
   *           type: string
   *           example: "john@example.com"
   *       - in: query
   *         name: sortBy
   *         required: false
   *         description: Field to sort by
   *         schema:
   *           type: string
   *           enum: [firstName, lastName, email, createdAt, businessName]
   *           default: createdAt
   *           example: createdAt
   *       - in: query
   *         name: sortOrder
   *         required: false
   *         description: Sort order
   *         schema:
   *           type: string
   *           enum: [asc, desc]
   *           default: desc
   *           example: desc
   *       - in: query
   *         name: emailVerified
   *         required: false
   *         description: Filter by email verification status
   *         schema:
   *           type: boolean
   *           example: true
   *     responses:
   *       200:
   *         description: Paginated list of users retrieved successfully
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
   *                     users:
   *                       type: array
   *                       items:
   *                         $ref: '#/components/schemas/User'
   *                     pagination:
   *                       type: object
   *                       properties:
   *                         page:
   *                           type: integer
   *                           example: 1
   *                         limit:
   *                           type: integer
   *                           example: 10
   *                         total:
   *                           type: integer
   *                           example: 45
   *                         totalPages:
   *                           type: integer
   *                           example: 5
   *                         hasNextPage:
   *                           type: boolean
   *                           example: true
   *                         hasPrevPage:
   *                           type: boolean
   *                           example: false
   *                     filters:
   *                       type: object
   *                       properties:
   *                         role:
   *                           type: string
   *                           example: user
   *                         active:
   *                           type: boolean
   *                           example: true
   *                         search:
   *                           type: string
   *                           example: "john"
   *                         emailVerified:
   *                           type: boolean
   *                           example: true
   *       400:
   *         description: Invalid pagination parameters
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/ErrorResponse'
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       403:
   *         $ref: '#/components/responses/ForbiddenError'
   */
  static async getUsersWithPagination(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) {
    try {
      const {
        page = '1',
        limit = '10',
        role,
        active,
        search,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        emailVerified,
      } = req.query;

      // Validate pagination parameters
      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);

      if (isNaN(pageNum) || pageNum < 1) {
        return next(new AppError('Page must be a positive integer', 400));
      }

      if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
        return next(new AppError('Limit must be between 1 and 100', 400));
      }

      // Validate sort parameters
      const validSortFields = [
        'firstName',
        'lastName',
        'email',
        'createdAt',
        'businessName',
      ];
      if (!validSortFields.includes(sortBy as string)) {
        return next(new AppError('Invalid sortBy field', 400));
      }

      if (!['asc', 'desc'].includes(sortOrder as string)) {
        return next(new AppError('sortOrder must be asc or desc', 400));
      }

      // Build filters object
      const filters: any = {};

      if (role && ['admin', 'user'].includes(role as string)) {
        filters.role = role as 'admin' | 'user';
      }

      if (active !== undefined) {
        filters.active = active === 'true';
      }

      if (emailVerified !== undefined) {
        filters.emailVerified = emailVerified === 'true';
      }

      if (search) {
        filters.search = search as string;
      }

      // Call service method with pagination and filters
      const result = await UserService.getUsersWithPagination(filters, {
        page: pageNum,
        limit: limitNum,
        sortBy: validSortFields.includes(sortBy as string)
          ? (sortBy as 'createdAt' | 'email' | 'businessName' | 'signupDate')
          : 'createdAt',
        sortOrder: sortOrder as 'asc' | 'desc',
      });

      res.status(200).json({
        success: true,
        data: {
          users: result.data,
          pagination: result.pagination,
          filters: {
            ...(filters.role && { role: filters.role }),
            ...(filters.active !== undefined && { active: filters.active }),
            ...(filters.search && { search: filters.search }),
            ...(filters.emailVerified !== undefined && {
              emailVerified: filters.emailVerified,
            }),
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }
}
