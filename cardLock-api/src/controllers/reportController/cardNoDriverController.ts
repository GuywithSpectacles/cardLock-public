// src/controllers/reportController/cardNoDriverController.ts

import { Response, NextFunction } from 'express';
import { WexCardNoDriverService } from '../../services/soapService/reports/getCardsWithNoDriverId/cardNoDriverService.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../../middleware/authenticator.js';
import { ValidatedRequest } from '../../middleware/validation.js';
import { maskCardNumber } from '../../utils/transactionUtils.js';

export class CardNoDriverController {
  /**
   * Get all cards with no driver ID
   * @route GET /api/v1/reports/cards-no-driver
   */
  static async getCardsWithNoDriverId(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { cardType, showFullCardNumber } = req.validatedQuery || {};

      logger.info('Fetching cards with no driver ID', {
        cardType: cardType || 'all',
        showFullCardNumber: showFullCardNumber || 'true',
        userId: req.user?.id,
        userRole: req.user?.role,
      });

      const response = await WexCardNoDriverService.getCardsWithNoDriverId(
        cardType as string | undefined
      );

      // Mask card numbers if needed
      const processedCardNumbers = true
        ? response.cardNumbers
        : response.cardNumbers.map((card) => maskCardNumber(card));

      res.status(200).json({
        success: true,
        data: processedCardNumbers,
        count: response.totalCount,
        message: response.message,
        filters: {
          cardType: cardType || 'all',
          showFullCardNumber: showFullCardNumber || false,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get paginated cards with no driver ID
   * @route GET /api/v1/reports/cards-no-driver/paginated
   */
  static async getCardsWithNoDriverIdPaginated(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { cardType, showFullCardNumber, page, limit } = req.validatedQuery || {};

      logger.info('Fetching paginated cards with no driver ID', {
        cardType: cardType || 'all',
        page,
        limit,
        userId: req.user?.id,
      });

      const result = await WexCardNoDriverService.getCardsPaginated(
        parseInt(page as string) || 1,
        parseInt(limit as string) || 50,
        cardType as string | undefined
      );

      // Mask card numbers if needed
      const processedCardNumbers = showFullCardNumber
        ? result.cardNumbers
        : result.cardNumbers.map((card) => maskCardNumber(card));

      res.status(200).json({
        success: true,
        data: processedCardNumbers,
        pagination: {
          page: result.page,
          limit: result.limit,
          totalCount: result.totalCount,
          totalPages: result.totalPages,
        },
        filters: {
          cardType: cardType || 'all',
          showFullCardNumber: showFullCardNumber || false,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Check if a specific card has no driver ID
   * @route GET /api/v1/reports/cards-no-driver/check/:cardNumber
   */
  static async checkCardWithoutDriver(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { cardNumber } = req.validatedParams;

      logger.info('Checking if card has no driver ID', {
        cardNumber: maskCardNumber(cardNumber as string),
        userId: req.user?.id,
      });

      const isWithoutDriver = await WexCardNoDriverService.isCardWithoutDriver(
        cardNumber as string
      );

      res.status(200).json({
        success: true,
        data: {
          cardNumber: maskCardNumber(cardNumber as string),
          hasNoDriverId: isWithoutDriver,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get count of cards without driver ID
   * @route GET /api/v1/reports/cards-no-driver/count
   */
  static async getCountWithoutDriver(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { cardType } = req.validatedQuery || {};

      logger.info('Fetching count of cards with no driver ID', {
        cardType: cardType || 'all',
        userId: req.user?.id,
      });

      const count = await WexCardNoDriverService.getCountWithoutDriver(
        cardType as string | undefined
      );

      res.status(200).json({
        success: true,
        data: {
          count,
          cardType: cardType || 'all',
        },
      });
    } catch (error) {
      next(error);
    }
  }
}