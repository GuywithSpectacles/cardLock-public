// src/routes/v1/dailyPricing.ts
import { Router } from 'express';
import multer from 'multer';
import { DailyPricingController } from '../../controllers/reportController/dailyPricingController.js';
import { createAuthenticator } from '../../middleware/authenticator.js';
import { AuthService } from '../../services/authService/index.js';
import {
  validateListDailyPricing,
  validateUpdateDailyPricing,
  validateDailyPricingId,
  validateFileUpload,
} from '../../middleware/dailyPricingValidation.js';

const router = Router();

// Create authenticator
const authenticator = createAuthenticator({
  verifyToken: AuthService.verifyToken.bind(AuthService),
  getCurrentUser: AuthService.getCurrentUser.bind(AuthService),
});

// Configure multer for file uploads (in-memory storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'));
    }
  },
});

// All routes require authentication
router.use(authenticator.authenticate);

/**
 * @route GET /api/v1/daily-pricing
 * @desc List all daily pricing (Admin + User)
 * @access Protected
 */
router.get(
  '/',
  authenticator.requireUser,
  validateListDailyPricing,
  DailyPricingController.list
);

/**
 * @route GET /api/v1/daily-pricing/:id
 * @desc Get daily pricing by ID (Admin + User)
 * @access Protected
 */
router.get(
  '/:id',
  authenticator.requireUser,
  validateDailyPricingId,
  DailyPricingController.getById
);

/**
 * @route POST /api/v1/daily-pricing
 * @desc Create daily pricing (Admin only)
 * @access Admin
 */
router.post(
  '/',
  authenticator.requireAdmin,
  upload.single('file'),
  validateFileUpload,
  DailyPricingController.create
);

/**
 * @route PUT /api/v1/daily-pricing/:id
 * @desc Update daily pricing (Admin only)
 * @access Admin
 */
router.put(
  '/:id',
  authenticator.requireAdmin,
  validateDailyPricingId,
  upload.single('file'),
  validateUpdateDailyPricing,
  DailyPricingController.update
);

/**
 * @route DELETE /api/v1/daily-pricing/:id
 * @desc Delete daily pricing (Admin only)
 * @access Admin
 */
router.delete(
  '/:id',
  authenticator.requireAdmin,
  validateDailyPricingId,
  DailyPricingController.delete
);

export { router as dailyPricingRoutes };