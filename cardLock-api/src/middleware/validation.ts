// src/middleware/validation.ts
import { Request, Response, NextFunction } from 'express';
import { z, ZodSchema } from 'zod';
import { AppError } from './errorHandler.js';

export interface ValidatedRequest<TBody = any, TParams = any, TQuery = any>
  extends Request {
  validatedBody: TBody;
  validatedParams: TParams;
  validatedQuery: TQuery;
}

/**
 * @swagger
 * components:
 *   schemas:
 *     RegisterRequest:
 *       type: object
 *       required:
 *         - email
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           example: user@example.com
 *         firstName:
 *           type: string
 *           minLength: 1
 *           maxLength: 50
 *           example: John
 *         lastName:
 *           type: string
 *           minLength: 1
 *           maxLength: 50
 *           example: Doe
 *         businessName:
 *           type: string
 *           minLength: 1
 *           maxLength: 100
 *           example: "Acme Corp"
 *         address:
 *           type: string
 *           maxLength: 255
 *           example: "123 Main St, City, State"
 *         website:
 *           type: string
 *           format: url
 *           maxLength: 255
 *           example: "https://example.com"
 *         noOfCards:
 *           type: integer
 *           minimum: 0
 *           example: 10
 *         currentSuppliers:
 *           type: string
 *           maxLength: 255
 *           example: "Shell, BP"
 *         phoneCall:
 *           type: string
 *           maxLength: 20
 *           example: "+1234567890"
 *         contactNumber:
 *           type: string
 *           maxLength: 20
 *           example: "+1234567890"
 *         stateProvince:
 *           type: string
 *           maxLength: 50
 *           example: "California"
 *         marginCentsPerLiter:
 *           type: number
 *           minimum: 0
 *           maximum: 999999.99
 *           example: 5.50
 *         notes:
 *           type: string
 *           maxLength: 1000
 *           example: "Additional information"
 *         metadata:
 *            type: object
 *            additionalProperties: true
 *            description: Custom metadata fields
 *            example: { "source": "web", "campaign": "summer2023" }
 *         signupDate:
 *           type: string
 *           format: date
 *           example: "2023-10-01"
 *         isActive:
 *           type: boolean
 *           example: true
 *
 *     LoginRequest:
 *       type: object
 *       required:
 *         - email
 *         - password
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           example: user@example.com
 *         password:
 *           type: string
 *           example: securePassword123
 *
 *     ChangePasswordRequest:
 *       type: object
 *       required:
 *         - currentPassword
 *         - newPassword
 *       properties:
 *         currentPassword:
 *           type: string
 *           example: currentPassword123
 *         newPassword:
 *           type: string
 *           minLength: 6
 *           example: newSecurePassword123
 *
 *     RefreshTokenRequest:
 *       type: object
 *       properties:
 *         refreshToken:
 *           type: string
 *           description: Optional if provided via cookie
 *           example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *
 *     UpdateUserRequest:
 *       type: object
 *       properties:
 *         firstName:
 *           type: string
 *           minLength: 1
 *           maxLength: 50
 *           example: John
 *         lastName:
 *           type: string
 *           minLength: 1
 *           maxLength: 50
 *           example: Doe
 *         email:
 *           type: string
 *           format: email
 *           example: newemail@example.com
 *         role:
 *           type: string
 *           enum: [admin, user]
 *           description: Only admins can change roles
 *           example: user
 *        businessName:
 *           type: string
 *           minLength: 1
 *           maxLength: 100
 *           example: "Acme Corp"
 *         address:
 *           type: string
 *           maxLength: 255
 *           example: "123 Main St, City, State"
 *         website:
 *           type: string
 *           format: url
 *           maxLength: 255
 *           example: "https://example.com"
 *         noOfCards:
 *           type: integer
 *           minimum: 0
 *           example: 10
 *         currentSuppliers:
 *           type: string
 *           maxLength: 255
 *           example: "Shell, BP"
 *         phoneCall:
 *           type: string
 *           maxLength: 20
 *           example: "+1234567890"
 *         contactNumber:
 *           type: string
 *           maxLength: 20
 *           example: "+1234567890"
 *         stateProvince:
 *           type: string
 *           maxLength: 50
 *           example: "California"
 *         marginCentsPerLiter:
 *           type: number
 *           minimum: 0
 *           maximum: 999999.99
 *           example: 5.50
 *         notes:
 *           type: string
 *           maxLength: 1000
 *           example: "Additional information"
 *         metadata:
 *            type: object
 *            additionalProperties: true
 *            description: Custom metadata fields
 *            example: { "source": "web", "campaign": "summer2023" }
 *        signupDate:
 *           type: string
 *           format: date
 *           example: "2023-10-01"
 *         isActive:
 *           type: boolean
 *           description: Only admins can change active status
 *           example: true
 */

// Generic validation middleware factory
export const validate = (schema: {
  body?: ZodSchema;
  params?: ZodSchema;
  query?: ZodSchema;
}) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const validationErrors: string[] = [];

      // Validate body
      if (schema.body) {
        try {
          (req as ValidatedRequest).validatedBody = schema.body.parse(req.body);
        } catch (error) {
          if (error instanceof z.ZodError) {
            validationErrors.push(
              ...error.issues.map(
                (e) => `Body: ${e.path.join('.')} - ${e.message}`
              )
            );
          }
        }
      }

      // Validate params
      if (schema.params) {
        try {
          (req as ValidatedRequest).validatedParams = schema.params.parse(
            req.params
          );
        } catch (error) {
          if (error instanceof z.ZodError) {
            validationErrors.push(
              ...error.issues.map(
                (e: z.ZodIssue) => `Params: ${e.path.join('.')} - ${e.message}`
              )
            );
          }
        }
      }

      // Validate query
      if (schema.query) {
        try {
          (req as ValidatedRequest).validatedQuery = schema.query.parse(
            req.query
          );
        } catch (error) {
          if (error instanceof z.ZodError) {
            validationErrors.push(
              ...error.issues.map(
                (e: z.ZodIssue) => `Query: ${e.path.join('.')} - ${e.message}`
              )
            );
          }
        }
      }

      if (validationErrors.length > 0) {
        return next(
          new AppError(`Validation errors: ${validationErrors.join(', ')}`, 400)
        );
      }

      next();
    } catch (error) {
      next(new AppError('Validation middleware error', 500));
    }
  };
};

// Specific validation middlewares for auth routes
export const validateRegister = validate({
  body: z.object({
    email: z.string().email('Invalid email format'),
    firstName: z.string().min(1, 'First name is required').max(50).optional(),
    lastName: z.string().min(1, 'Last name is required').max(50).optional(),
    businessName: z.string().min(1).max(100).optional(),
    address: z.string().max(255).optional(),
    website: z.string().url('Invalid website URL').max(255).optional(),
    noOfCards: z.number().int().min(0).optional(),
    currentSuppliers: z.string().max(255).optional(),
    phoneCall: z
      .string()
      .max(20)
      // .regex(/^[\+]?[1-9][\d]{0,15}$/, 'Invalid contact number format')
      .optional(),
    contactNumber: z
      .string()
      .max(20)
      // .regex(/^[\+]?[1-9][\d]{0,15}$/, 'Invalid contact number format')
      .optional(),
    stateProvince: z.string().max(50).optional(),
    marginCentsPerLiter: z.number().min(0).max(999999.99).optional(),
    notes: z.string().max(1000).optional(),
    signupDate: z.coerce.date().optional(),
    metadata: z
      .record(z.string(), z.any())
      .nullable()
      .optional()
      .refine((val) => {
        if (!val) return true;
        return Object.keys(val).length <= 50;
      }, 'Metadata cannot have more than 50 keys'),
    isActive: z.boolean().optional(),
    role: z.enum(['admin', 'user']).optional(),
  }),
});

export const validateLogin = validate({
  body: z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const validateChangePassword = validate({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(6, 'New password must be at least 6 characters'),
  }),
});

export const validateRefreshToken = validate({
  body: z.object({
    refreshToken: z.string().optional(),
  }),
});

export const validateVerifyEmail = validate({
  params: z.object({
    userId: z.string().uuid('Invalid user ID format'),
  }),
});

// User-related validations
export const validateUserParams = validate({
  params: z.object({
    id: z.string().uuid('Invalid user ID format'),
  }),
});

export const validateUpdateUser = validate({
  params: z.object({
    id: z.string().uuid('Invalid user ID format'),
  }),
  body: z
    .object({
      firstName: z.string().min(1).max(50).optional().nullable(),
      lastName: z.string().min(1).max(50).optional().nullable(),
      email: z.string().email().optional().nullable(),
      role: z.enum(['admin', 'user']).optional().nullable(),
      businessName: z.string().min(1).max(100).optional().nullable(),
      address: z.string().max(255).optional().nullable(),
      website: z
        .string()
        .url('Invalid website URL')
        .max(255)
        .optional()
        .nullable(),
      noOfCards: z.number().int().min(0).optional().nullable(),
      signupDate: z.coerce.date().optional(),
      currentSuppliers: z.string().max(255).optional().nullable(),
      phoneCall: z
        .string()
        .max(20)
        // .regex(/^[\+]?[1-9][\d]{0,15}$/, 'Invalid contact number format')
        .optional()
        .nullable(),
      contactNumber: z
        .string()
        .max(20)
        // .regex(/^[\+]?[1-9][\d]{0,15}$/, 'Invalid contact number format')
        .optional()
        .nullable(),
      stateProvince: z.string().max(50).optional().nullable(),
      marginCentsPerLiter: z
        .union([z.number(), z.string(), z.null()])
        .transform((val) => {
          if (val === null || val === undefined) return undefined;
          const num = typeof val === 'string' ? parseFloat(val) : val;
          return num;
        })
        .refine(
          (val) => val === undefined || !isNaN(val as number),
          'Margin must be a valid number'
        )
        .refine(
          (val) => val === undefined || (val as number) >= 0,
          'Margin cannot be negative'
        )
        .refine(
          (val) => val === undefined || (val as number) <= 999999.99,
          'Margin too large'
        )
        .optional()
        .nullable(),
      notes: z.string().max(1000).optional().nullable(),
      metadata: z
        .record(z.string(), z.any())
        .optional()
        .refine((val) => {
          if (!val) return true;
          return Object.keys(val).length <= 50;
        }, 'Metadata cannot have more than 50 keys')
        .nullable(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export const validatePaginationQuery = validate({
  query: z.object({
    page: z.coerce.number().min(1).default(1),
    limit: z.coerce.number().min(1).max(100).default(10),
    sortBy: z.string().optional(),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
    role: z.enum(['admin', 'user']).optional(),
    isActive: z.coerce.boolean().optional(),
    search: z.string().optional(),
  }),
});

// Sanitization helpers
export const sanitizeInput = (input: string): string => {
  return input
    .trim()
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
};

export const sanitizeEmail = (email: string): string => {
  return email.toLowerCase().trim();
};

// Custom validation functions
export const isValidPassword = (password: string): boolean => {
  // At least 6 characters, at least one letter and one number
  const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d@$!%*#?&]{6,}$/;
  return passwordRegex.test(password);
};

export const isStrongPassword = (password: string): boolean => {
  // At least 8 characters, uppercase, lowercase, number, special character
  const strongPasswordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  return strongPasswordRegex.test(password);
};

// Rate limiting validation
export const validateRateLimit = (maxRequests: number, windowMs: number) => {
  const requestCounts = new Map<string, { count: number; resetTime: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    const clientId = req.ip || 'anonymous';
    const now = Date.now();

    const clientData = requestCounts.get(clientId);

    if (!clientData || now > clientData.resetTime) {
      requestCounts.set(clientId, { count: 1, resetTime: now + windowMs });
      return next();
    }

    if (clientData.count >= maxRequests) {
      return next(
        new AppError('Too many requests, please try again later', 429)
      );
    }

    clientData.count++;
    next();
  };
};

export const cardLockLoginSchema = z.object({
  user: z
    .string()
    .min(1, 'Username is required')
    .max(25, 'Username cannot exceed 25 characters')
    .trim(),
  password: z
    .string()
    .min(1, 'Password is required')
    .max(30, 'Password cannot exceed 30 characters'),
});

export const validateCardLockLogout = validate({
  body: z.object({
    clientId: z
      .string()
      .min(1, 'Client ID is required')
      .max(100, 'Client ID too long'),
  }),
});
