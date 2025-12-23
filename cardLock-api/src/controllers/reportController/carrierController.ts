// src/controllers/reportController/carrierController.ts

import { Response, NextFunction } from 'express';
import { WexCarrierService } from '../../services/soapService/reports/getCarrierInfo/carrierService.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../../middleware/authenticator.js';
import { ValidatedRequest } from '../../middleware/validation.js';

export class CarrierController {
  /**
   * Get all carriers (cardholders) - FULL OBJECTS
   * @route GET /api/v1/reports/carriers
   */
  static async getCarriers(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      logger.info('Fetching all carriers (full objects)', {
        userId: req.user?.id,
        userRole: req.user?.role,
      });

      const response = await WexCarrierService.getCarriers();

      res.status(200).json({
        success: true,
        data: response.carriers,
        count: response.totalCount,
        message: response.message,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get carrier IDs only
   * @route GET /api/v1/reports/carriers/ids
   */
  static async getCarrierIds(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      logger.info('Fetching carrier IDs only', {
        userId: req.user?.id,
      });

      const ids = await WexCarrierService.getCarrierIds();

      res.status(200).json({
        success: true,
        data: ids,
        count: ids.length,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get cardholder names only
   * @route GET /api/v1/reports/carriers/names
   */
  static async getCardholderNames(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      logger.info('Fetching cardholder names only', {
        userId: req.user?.id,
      });

      const names = await WexCarrierService.getCardholderNames();

      res.status(200).json({
        success: true,
        data: names,
        count: names.length,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get carrier by carrier ID
   * @route GET /api/v1/reports/carriers/:carrierId
   */
  static async getCarrierById(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { carrierId } = req.validatedParams;

      logger.info('Fetching carrier by ID', {
        carrierId,
        userId: req.user?.id,
      });

      const carrier = await WexCarrierService.getCarrierById(
        carrierId as string
      );

      if (!carrier) {
        throw new AppError('Carrier not found', 404);
      }

      res.status(200).json({
        success: true,
        data: carrier,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Search carriers by name (cardholder names)
   * @route GET /api/v1/reports/carriers/search
   */
  static async searchCarriers(
    req: AuthenticatedRequest & ValidatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { query } = req.validatedQuery;

      logger.info('Searching carriers', {
        query,
        userId: req.user?.id,
      });

      const carriers = await WexCarrierService.searchCarriers(query as string);

      res.status(200).json({
        success: true,
        data: carriers,
        count: carriers.length,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get carriers with location groups enabled
   * @route GET /api/v1/reports/carriers/location-groups
   */
  static async getCarriersWithLocationGroups(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      logger.info('Fetching carriers with location groups', {
        userId: req.user?.id,
      });

      const carriers = await WexCarrierService.getCarriersWithLocationGroups();

      res.status(200).json({
        success: true,
        data: carriers,
        count: carriers.length,
      });
    } catch (error) {
      next(error);
    }
  }
}