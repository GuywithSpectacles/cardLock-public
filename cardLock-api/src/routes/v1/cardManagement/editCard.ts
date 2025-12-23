// src/routes/v1/cardManagement/editCard.ts

import { Router } from 'express';
import { EditCardController } from '../../../controllers/cardManagementController/editCard.js';
import { createAuthenticator } from '../../../middleware/authenticator.js';
import { AuthService } from '../../../services/authService/index.js';
import { validateUpdateCardStatus } from '../../../middleware/cardManagementValidations/editCardValidation.js';
import { validateGetCardDetails } from '../../../middleware/cardManagementValidations/getCardDetailsValidation.js';
import { validateResetCardPin } from '../../../middleware/cardManagementValidations/resetCardPinValidation.js';
import { validateGetCardRejectTrans } from '../../../middleware/cardManagementValidations/getCardRejectTransValidation.js';
import { validateGetCardStatusHistory } from '../../../middleware/cardManagementValidations/cardStatusHistoryValidation.js';

const router = Router();

// Create authenticator
const authenticator = createAuthenticator({
  verifyToken: AuthService.verifyToken.bind(AuthService),
  getCurrentUser: AuthService.getCurrentUser.bind(AuthService),
});

// All routes require authentication and admin role
router.use(authenticator.authenticate);
router.use(authenticator.requireAdmin);

/**
 * @route GET /api/v1/card-management/cards/:cardNumber/details
 * @desc Get card details for editing
 * @access Admin Only
 */
router.get(
  '/:cardNumber/details',
  validateGetCardDetails,
  EditCardController.getCardDetails
);

/**
 * @route PUT /api/v1/card-management/cards/:cardNumber/status
 * @desc Update card status (Active, Hold, Inactive)
 * @access Admin Only
 */
router.put(
  '/:cardNumber/status',
  validateUpdateCardStatus,
  EditCardController.updateCardStatus
);

/**
 * @route POST /api/v1/card-management/cards/:cardNumber/reset-pin
 * @desc Reset card PIN and send email
 * @access Admin Only
 */
router.post(
  '/:cardNumber/reset-pin',
  validateResetCardPin,
  EditCardController.resetCardPin
);

/**
 * @route GET /api/v1/card-management/cards/:cardNumber/rejections
 * @desc Get card rejection transactions
 * @query limit - Number of rejections to fetch (1-100, default: 10)
 * @query startDate - Optional start date (YYYY-MM-DD)
 * @query endDate - Optional end date (YYYY-MM-DD)
 * @access Admin Only
 */
router.get(
  '/:cardNumber/rejections',
  validateGetCardRejectTrans,
  EditCardController.getCardRejections
);

/**
 * @route GET /api/v1/card-management/cards/:cardNumber/status-history
 * @desc Get card status change history
 * @query startDate - Optional start date (YYYY-MM-DD)
 * @query endDate - Optional end date (YYYY-MM-DD)
 * @access Admin Only
 */
router.get(
  '/:cardNumber/status-history',
  validateGetCardStatusHistory,
  EditCardController.getStatusHistory
);

export { router as EditCardRouter };