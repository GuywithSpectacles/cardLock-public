// src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from 'express';
import { logger } from '../config/logger.js';
import { ZodError } from 'zod';
import jwt from 'jsonwebtoken';

export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;
  field?: string;

  constructor(message: string, statusCode: number, field?: string) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.field = field;
    Error.captureStackTrace(this, this.constructor);
  }
}

// Specific error classes for better error handling
export class ValidationError extends AppError {
  constructor(message: string, field?: string) {
    super(message, 400, field);
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication failed') {
    super(message, 401);
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Insufficient permissions') {
    super(message, 403);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409);
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Too many requests') {
    super(message, 429);
  }
}

// Error response interface
interface ErrorResponse {
  success: boolean;
  error: {
    message: string;
    status: number;
    timestamp: string;
    path?: string;
    method?: string;
    field?: string;
    details?: any;
  };
}

// Handle different types of errors
const handleCastError = (error: any): AppError => {
  return new ValidationError(`Invalid ${error.path}: ${error.value}`);
};

const handleDuplicateFieldsError = (error: any): AppError => {
  const value = error.errmsg?.match(/(["'])(\\?.)*?\1/)?.[0];
  return new ConflictError(
    `Duplicate field value: ${value}. Please use another value!`
  );
};

const handleValidationError = (error: any): AppError => {
  const errors = Object.values(error.errors).map((err: any) => err.message);
  return new ValidationError(`Invalid input data. ${errors.join('. ')}`);
};

const handleZodError = (error: any): AppError => {
  const messages = error.errors.map((err: any) => {
    const path = err.path.join('.');
    return `${path}: ${err.message}`;
  });

  return new ValidationError(`Validation failed: ${messages.join(', ')}`);
};

const handleJWTError = (): AppError => {
  return new AuthenticationError('Invalid token. Please log in again!');
};

const handleJWTExpiredError = (): AppError => {
  return new AuthenticationError(
    'Your token has expired! Please log in again.'
  );
};

const sendErrorDev = (err: AppError, req: Request, res: Response): void => {
  const errorResponse: ErrorResponse = {
    success: false,
    error: {
      message: err.message,
      status: err.statusCode,
      timestamp: new Date().toISOString(),
      path: req.path,
      method: req.method,
      field: err.field,
      details: {
        stack: err.stack,
        name: err.name,
        isOperational: err.isOperational,
      },
    },
  };

  res.status(err.statusCode).json(errorResponse);
};

const sendErrorProd = (err: AppError, req: Request, res: Response): void => {
  // Operational, trusted error: send message to client
  if (err.isOperational) {
    const errorResponse: ErrorResponse = {
      success: false,
      error: {
        message: err.message,
        status: err.statusCode,
        timestamp: new Date().toISOString(),
        path: req.path,
        method: req.method,
        field: err.field,
      },
    };

    res.status(err.statusCode).json(errorResponse);
  } else {
    // Programming or other unknown error: don't leak error details
    logger.error('ERROR 💥:', {
      error: err,
      request: {
        path: req.path,
        method: req.method,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
      },
    });

    const errorResponse: ErrorResponse = {
      success: false,
      error: {
        message: 'Something went wrong!',
        status: 500,
        timestamp: new Date().toISOString(),
      },
    };

    res.status(500).json(errorResponse);
  }
};

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  err.statusCode = err.statusCode || 500;

  // Log the error
  logger.error({
    message: err.message,
    statusCode: err.statusCode,
    stack: err.stack,
    path: req.path,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    body: req.method !== 'GET' ? req.body : undefined,
    params: req.params,
    query: req.query,
  });

  let error = { ...err };
  error.message = err.message;

  // Handle specific error types
  if (err instanceof ZodError) {
    error = handleZodError(err);
  } else if (err.name === 'CastError') {
    error = handleCastError(err);
  } else if (err.code === 11000) {
    error = handleDuplicateFieldsError(err);
  } else if (err.name === 'ValidationError') {
    error = handleValidationError(err);
  } else if (err.name === 'JsonWebTokenError') {
    error = handleJWTError();
  } else if (err.name === 'TokenExpiredError') {
    error = handleJWTExpiredError();
  }

  // Send error response based on environment
  if (process.env.NODE_ENV === 'development') {
    sendErrorDev(error, req, res);
  } else {
    sendErrorProd(error, req, res);
  }
};

// Async error wrapper
export const catchAsync = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
};

// 404 handler for unhandled routes
export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  next(new NotFoundError(`Route ${req.originalUrl} not found`));
};

// Security error handlers
export const handleSecurityError = (type: string, req: Request): AppError => {
  logger.warn(`Security violation: ${type}`, {
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    path: req.path,
    method: req.method,
  });

  switch (type) {
    case 'RATE_LIMIT':
      return new RateLimitError(
        'Too many requests from this IP, please try again later'
      );
    case 'INVALID_ORIGIN':
      return new AuthorizationError('Invalid origin');
    case 'SUSPICIOUS_ACTIVITY':
      return new AuthorizationError('Suspicious activity detected');
    default:
      return new AppError('Security error', 403);
  }
};

// Database error handler
export const handleDatabaseError = (err: any): AppError => {
  if (err.code === 'P2002') {
    // Prisma unique constraint
    return new ConflictError('Resource already exists');
  } else if (err.code === 'P2025') {
    // Prisma record not found
    return new NotFoundError('Resource');
  } else if (err.code === 'P2003') {
    // Prisma foreign key constraint
    return new ValidationError('Invalid reference to related resource');
  }

  return new AppError('Database operation failed', 500);
};
