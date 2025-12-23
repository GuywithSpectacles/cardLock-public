// src/middleware/security.ts
import helmet from 'helmet';
import { Request, Response, NextFunction } from 'express';
import sanitizeHtml from 'sanitize-html';

export const applySecurity = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Apply Helmet security headers
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'fonts.googleapis.com'],
        fontSrc: ["'self'", 'fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'"],
        frameSrc: ["'none'"],
        objectSrc: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
  })(req, res, () => {
    // Sanitize req.body for sensitive endpoints
    if (req.path.includes('/auth') || req.path.includes('/users')) {
      if (req.body && typeof req.body === 'object') {
        Object.keys(req.body).forEach((key) => {
          if (typeof req.body[key] === 'string') {
            req.body[key] = sanitizeHtml(req.body[key], {
              allowedTags: [], // Remove all HTML tags
              allowedAttributes: {}, // Remove all attributes
            });
          }
        });
      }

      // Prevent caching of sensitive endpoints
      res.setHeader(
        'Cache-Control',
        'no-store, no-cache, must-revalidate, private'
      );
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }

    // Add custom security headers
    res.setHeader('X-API-Version', '1.0.0');
    res.setHeader('X-Response-Time', Date.now().toString());

    next();
  });
};
