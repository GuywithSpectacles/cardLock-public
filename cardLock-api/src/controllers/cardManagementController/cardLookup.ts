// src/controllers/cardManagementController/cardLookup.ts
import { Response, NextFunction } from 'express';
import { CardLookupService } from '../../services/soapService/cardManagement/cardLookup/cardLookupService.js';
import { logger } from '../../config/logger.js';
import { catchAsync } from '../../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../../middleware/authenticator.js';
import type { CardLookupQuery } from '../../middleware/cardManagementValidations/cardLookupValidation.js';

export class CardLookupController {
  /**
   * @swagger
   * /card-management/cards:
   *   get:
   *     summary: Search and lookup cards
   *     description: Search for cards using various filters with pagination support
   *     tags: [Card Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     parameters:
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           minimum: 1
   *           default: 1
   *         description: Page number
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           minimum: 1
   *           maximum: 100
   *           default: 10
   *         description: Items per page
   *       - in: query
   *         name: searchType
   *         schema:
   *           type: string
   *           enum: [NUMBER, UNIT, DRIVERID, DRIVERNAME]
   *         description: Type of search to perform
   *       - in: query
   *         name: searchParam
   *         schema:
   *           type: string
   *         description: Search parameter value
   *       - in: query
   *         name: status
   *         schema:
   *           type: string
   *           enum: [A, H, U, I, ALL]
   *         description: Card status filter (A=Active, H=Hold, U=Fraud, I=Inactive, ALL=All)
   *       - in: query
   *         name: payrUse
   *         schema:
   *           type: string
   *           enum: [B, P, N]
   *         description: Payroll use filter (P=Payroll Only, B=Both, N=Company Only)
   *     responses:
   *       200:
   *         description: Cards retrieved successfully
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 success:
   *                   type: boolean
   *                   example: true
   *                 data:
   *                   type: array
   *                   items:
   *                     type: object
   *                     properties:
   *                       cardNumber:
   *                         type: string
   *                       policyNumber:
   *                         type: number
   *                       unit:
   *                         type: string
   *                       driverId:
   *                         type: string
   *                       driverName:
   *                         type: string
   *                       xRef:
   *                         type: string
   *                       status:
   *                         type: string
   *                       smartFunds:
   *                         type: string
   *                 pagination:
   *                   type: object
   *                   properties:
   *                     page:
   *                       type: number
   *                     limit:
   *                       type: number
   *                     total:
   *                       type: number
   *                     totalPages:
   *                       type: number
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   *       400:
   *         $ref: '#/components/responses/ValidationError'
   */
  static lookupCards = catchAsync(
    async (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ) => {
      const validatedQuery = (req as any).validatedQuery as CardLookupQuery;

      logger.info('Card lookup request', {
        userId: req.user?.id,
        filters: validatedQuery,
      });

      const result = await CardLookupService.lookupCards({
        searchType: validatedQuery.searchType,
        searchParam: validatedQuery.searchParam,
        status: validatedQuery.status,
        payrUse: validatedQuery.payrUse,
        page: validatedQuery.page,
        limit: validatedQuery.limit,
      });

      logger.info('Card lookup successful', {
        userId: req.user?.id,
        total: result.pagination.total,
        returned: result.data.length,
      });

      res.status(200).json({
        success: true,
        data: result.data,
        pagination: result.pagination,
        message: result.message,
      });
    }
  );

  /**
   * @swagger
   * /card-management/cards/{cardNumber}:
   *   get:
   *     summary: Get card by card number
   *     description: Retrieve a specific card by its card number
   *     tags: [Card Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     parameters:
   *       - in: path
   *         name: cardNumber
   *         required: true
   *         schema:
   *           type: string
   *         description: Card number to lookup
   *     responses:
   *       200:
   *         description: Card found
   *       404:
   *         description: Card not found
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   */
  static getCardByNumber = catchAsync(
    async (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ) => {
      const { cardNumber } = req.params;

      logger.info('Get card by number request', {
        userId: req.user?.id,
        cardNumber,
      });

      const card = await CardLookupService.getCardByNumber(cardNumber);

      if (!card) {
        return res.status(404).json({
          success: false,
          message: 'Card not found',
        });
      }

      logger.info('Card found', {
        userId: req.user?.id,
        cardNumber,
      });

      res.status(200).json({
        success: true,
        data: card,
      });
    }
  );

  /**
   * @swagger
   * /card-management/cards/driver/{driverId}:
   *   get:
   *     summary: Get cards by driver ID
   *     description: Retrieve all cards assigned to a specific driver
   *     tags: [Card Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     parameters:
   *       - in: path
   *         name: driverId
   *         required: true
   *         schema:
   *           type: string
   *         description: Driver ID to lookup
   *     responses:
   *       200:
   *         description: Cards found
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   */
  static getCardsByDriverId = catchAsync(
    async (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ) => {
      const { driverId } = req.params;

      logger.info('Get cards by driver ID request', {
        userId: req.user?.id,
        driverId,
      });

      const cards = await CardLookupService.getCardsByDriverId(driverId);

      logger.info('Cards found for driver', {
        userId: req.user?.id,
        driverId,
        count: cards.length,
      });

      res.status(200).json({
        success: true,
        data: cards,
        count: cards.length,
      });
    }
  );

  /**
   * @swagger
   * /card-management/cards/unit/{unit}:
   *   get:
   *     summary: Get cards by unit
   *     description: Retrieve all cards assigned to a specific unit
   *     tags: [Card Management]
   *     security:
   *       - bearerAuth: []
   *       - cookieAuth: []
   *     parameters:
   *       - in: path
   *         name: unit
   *         required: true
   *         schema:
   *           type: string
   *         description: Unit number to lookup
   *     responses:
   *       200:
   *         description: Cards found
   *       401:
   *         $ref: '#/components/responses/UnauthorizedError'
   */
  static getCardsByUnit = catchAsync(
    async (
      req: AuthenticatedRequest,
      res: Response,
      next: NextFunction
    ) => {
      const { unit } = req.params;

      logger.info('Get cards by unit request', {
        userId: req.user?.id,
        unit,
      });

      const cards = await CardLookupService.getCardsByUnit(unit);

      logger.info('Cards found for unit', {
        userId: req.user?.id,
        unit,
        count: cards.length,
      });

      res.status(200).json({
        success: true,
        data: cards,
        count: cards.length,
      });
    }
  );
}