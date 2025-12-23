// src/controllers/reportController/dailyPricingController.ts
import { Response, NextFunction } from 'express';
import { DailyPricingService } from '../../services/dailyPricingService/index.js';
import { logger } from '../../config/logger.js';
import { catchAsync } from '../../middleware/errorHandler.js';
import { AuthenticatedRequest } from '../../middleware/authenticator.js';

export class DailyPricingController {
  /**
   * @route POST /api/v1/daily-pricing
   * @desc Create a new daily pricing entry (Admin only)
   */
  static create = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'PDF file is required',
        });
      }

      const userId = req.user!.id;

      const result = await DailyPricingService.create({
        filename: req.file.originalname,
        fileBuffer: req.file.buffer,
        createdBy: userId,
      });

      logger.info('Daily pricing created', {
        id: result.id,
        filename: result.filename,
        createdBy: userId,
      });

      res.status(201).json({
        success: true,
        message: 'Daily pricing created successfully',
        data: result,
      });
    }
  );

  /**
   * @route GET /api/v1/daily-pricing/:id
   * @desc Get daily pricing by ID (Admin + User)
   */
  static getById = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const { id } = (req as any).validatedParams;

      const result = await DailyPricingService.getById(id);

      res.status(200).json({
        success: true,
        data: result,
      });
    }
  );

  /**
   * @route PUT /api/v1/daily-pricing/:id
   * @desc Update daily pricing (Admin only)
   */
  static update = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const { id } = (req as any).validatedParams;
      const validatedBody = (req as any).validatedBody || {};

      const result = await DailyPricingService.update({
        id,
        filename: validatedBody.filename || req.file?.originalname,
        fileBuffer: req.file?.buffer,
      });

      logger.info('Daily pricing updated', {
        id,
        filename: result.filename,
        updatedBy: req.user!.id,
      });

      res.status(200).json({
        success: true,
        message: 'Daily pricing updated successfully',
        data: result,
      });
    }
  );

  /**
   * @route DELETE /api/v1/daily-pricing/:id
   * @desc Delete daily pricing (Admin only)
   */
  static delete = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const { id } = (req as any).validatedParams;

      await DailyPricingService.delete(id);

      logger.info('Daily pricing deleted', {
        id,
        deletedBy: req.user!.id,
      });

      res.status(200).json({
        success: true,
        message: 'Daily pricing deleted successfully',
      });
    }
  );

  /**
   * @route GET /api/v1/daily-pricing
   * @desc List all daily pricing with filters (Admin + User)
   */
  static list = catchAsync(
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      const filters = (req as any).validatedQuery || {};

      const result = await DailyPricingService.list(filters);

      res.status(200).json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    }
  );
}