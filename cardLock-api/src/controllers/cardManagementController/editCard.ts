// src/controllers/cardManagementController/editCard.ts

import { Response, NextFunction } from 'express';
import { UpdateCardStatusService } from '../../services/soapService/cardManagement/updateCardStatus/updateCardStatusService.js';
import { GetCardDetailsService } from '../../services/soapService/cardManagement/getCardDetails/getCardDetailsService.js';
import { ResetCardPinService } from '../../services/soapService/cardManagement/resetCardPin/resetCardPinService.js';
import { GetCardRejectTransService } from '../../services/soapService/cardManagement/getCardRejectTrans/getCardRejectTransService.js';
import { CardStatusHistoryService } from '../../services/soapService/cardManagement/cardStatusHistory/cardStatusHistoryService.js';
import { logger } from '../../config/logger.js';
import { catchAsync } from '../../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../../middleware/authenticator.js';
import type {
  UpdateCardStatusBody,
  CardNumberParam,
} from '../../middleware/cardManagementValidations/editCardValidation.js';
import type { GetCardRejectTransQuery } from '../../middleware/cardManagementValidations/getCardRejectTransValidation.js';
import type { GetCardStatusHistoryQuery } from '../../middleware/cardManagementValidations/cardStatusHistoryValidation.js';

export class EditCardController {
  /**
   * @route GET /api/v1/card-management/cards/:cardNumber/details
   * @desc Get card details for editing
   * @access Admin Only
   */
  static getCardDetails = catchAsync(
    async (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ) => {
      const { cardNumber } = (req as any).validatedParams;

      logger.info('Get card details request', {
        userId: req.user?.id,
        cardNumber: cardNumber.substring(0, 10) + '...',
      });

      const result = await GetCardDetailsService.getCardDetails({
        cardNumber,
      });

      logger.info('Card details retrieved successfully', {
        userId: req.user?.id,
        cardNumber: cardNumber.substring(0, 10) + '...',
      });

      res.status(200).json({
        success: true,
        data: result.data,
      });
    }
  );

  /**
   * @route PUT /api/v1/card-management/cards/:cardNumber/status
   * @desc Update card status
   * @access Admin Only
   */
  static updateCardStatus = catchAsync(
    async (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ) => {
      const { status } = (req as any).validatedBody as UpdateCardStatusBody;
      const { cardNumber } = (req as any).validatedParams as CardNumberParam;

      // Get user info from authenticated request
      const userId = req.user?.id || 'unknown';
      const userName = `${req.user?.businessName || ''}`.trim() || 
                      req.user?.email || 
                      'Unknown User';

      logger.info('Card status update request', {
        userId,
        cardNumber: cardNumber.substring(0, 10) + '...',
        newStatus: status,
      });

      const result = await UpdateCardStatusService.updateStatus(
        { cardNumber, status },
        userId,
        userName
      );

      logger.info('Card status updated successfully', {
        userId,
        cardNumber: cardNumber.substring(0, 10) + '...',
        newStatus: status,
      });

      res.status(200).json({
        success: true,
        message: result.message,
        data: {
          cardNumber: result.cardNumber,
          status: result.newStatus,
        },
      });
    }
  );

  /**
   * @route POST /api/v1/card-management/cards/:cardNumber/reset-pin
   * @desc Reset card PIN and send email
   * @access Admin Only
   */
  static resetCardPin = catchAsync(
    async (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ) => {
      const { email } = (req as any).validatedBody;
      const { cardNumber } = (req as any).validatedParams;

      logger.info('Reset card PIN request', {
        userId: req.user?.id,
        cardNumber: cardNumber.substring(0, 10) + '...',
        email,
      });

      const result = await ResetCardPinService.resetPin({
        cardNumber,
        email,
      });

      logger.info('Card PIN reset successfully', {
        userId: req.user?.id,
        cardNumber: cardNumber.substring(0, 10) + '...',
        email,
      });

      res.status(200).json({
        success: true,
        message: result.message,
      });
    }
  );

  /**
   * @route GET /api/v1/card-management/cards/:cardNumber/rejections
   * @desc Get card rejection transactions
   * @access Admin Only
   */
  static getCardRejections = catchAsync(
    async (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ) => {
      const { cardNumber } = (req as any).validatedParams as CardNumberParam;
      const { limit, startDate, endDate } = (req as any).validatedQuery as GetCardRejectTransQuery;

      logger.info('Get card rejections request', {
        userId: req.user?.id,
        cardNumber: cardNumber.substring(0, 10) + '...',
        limit,
        dateRange: startDate && endDate ? { startDate, endDate } : 'default',
      });

      const result = await GetCardRejectTransService.getCardRejections({
        cardNumber,
        limit,
        startDate,
        endDate,
      });

      logger.info('Card rejections retrieved successfully', {
        userId: req.user?.id,
        cardNumber: cardNumber.substring(0, 10) + '...',
        count: result.totalCount,
      });

      res.status(200).json({
        success: true,
        data: {
          cardNumber: result.cardNumber,
          rejections: result.rejections,
          totalCount: result.totalCount,
        },
        message: result.message,
      });
    }
  );

  /**
   * @route GET /api/v1/card-management/cards/:cardNumber/status-history
   * @desc Get card status history
   * @access Admin Only
   */
  static getStatusHistory = catchAsync(
    async (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ) => {
      const { cardNumber } = (req as any).validatedParams as CardNumberParam;
      const { startDate, endDate } = (req as any).validatedQuery as GetCardStatusHistoryQuery;

      logger.info('Get card status history request', {
        userId: req.user?.id,
        cardNumber: cardNumber.substring(0, 10) + '...',
        dateRange: startDate && endDate ? { startDate, endDate } : 'all',
      });

      const result = await CardStatusHistoryService.getStatusHistory({
        cardNumber,
        startDate,
        endDate,
      });

      logger.info('Card status history retrieved successfully', {
        userId: req.user?.id,
        cardNumber: cardNumber.substring(0, 10) + '...',
        count: result.totalCount,
      });

      res.status(200).json({
        success: true,
        data: {
          cardNumber: result.cardNumber,
          history: result.history,
          totalCount: result.totalCount,
        },
      });
    }
  );
}