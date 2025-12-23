// src/services/dailyPricingService/dailyPricing.service.ts
import { db } from '../../database/index.js';
import { dailyPricing } from '../../database/schemas/dailyPricing.schema.js';
import { users } from '../../database/schemas/user.schema.js';
import { eq, desc, asc, and, gte, lte, count, sql } from 'drizzle-orm';
import { S3Service } from '../../utils/s3Service.js';
import { logger } from '../../config/logger.js';
import { AppError, NotFoundError } from '../../middleware/errorHandler.js';
import {
  CreateDailyPricingRequest,
  UpdateDailyPricingRequest,
  DailyPricingFilterOptions,
  DailyPricingResponse,
  DailyPricingListResponse,
} from './dailyPricing.interface.js';

export class DailyPricingService {
  /**
   * Create a new daily pricing entry
   */
  static async create(
    request: CreateDailyPricingRequest
  ): Promise<DailyPricingResponse> {
    try {
      // Upload file to S3
      const s3Key = S3Service.generateReportKey(
        request.createdBy,
        'daily-pricing',
        request.filename
      );

      const { key, url } = await S3Service.uploadFile(
        s3Key,
        request.fileBuffer,
        'application/pdf'
      );

      // Get day of week
      const now = new Date();
      const dayOfUpload = now.toLocaleDateString('en-US', { weekday: 'long' });

      // Create database entry
      const [newPricing] = await db
        .insert(dailyPricing)
        .values({
          filename: request.filename,
          s3Key: key,
          s3Url: url,
          dayOfUpload,
          dateOfUpload: now,
          createdBy: request.createdBy,
        })
        .returning();

      logger.info('Daily pricing created', {
        id: newPricing.id,
        filename: request.filename,
        createdBy: request.createdBy,
      });

      return this.mapToResponse(newPricing);
    } catch (error) {
      logger.error('Failed to create daily pricing', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new AppError('Failed to create daily pricing', 500);
    }
  }

  /**
   * Get daily pricing by ID
   */
  static async getById(id: string): Promise<DailyPricingResponse> {
    const result = await db
      .select({
        pricing: dailyPricing,
        user: {
          id: users.id,
          email: users.email,
          businessName: users.businessName,
        },
      })
      .from(dailyPricing)
      .leftJoin(users, eq(dailyPricing.createdBy, users.id))
      .where(eq(dailyPricing.id, id))
      .limit(1);

    if (!result || result.length === 0) {
      throw new NotFoundError('Daily pricing not found');
    }

    const { pricing, user } = result[0];

    return {
      ...this.mapToResponse(pricing),
      createdByUser: user ?? undefined,
    };
  }

  /**
   * Update daily pricing
   */
  static async update(
    request: UpdateDailyPricingRequest
  ): Promise<DailyPricingResponse> {
    try {
      // Check if exists
      const existing = await db
        .select()
        .from(dailyPricing)
        .where(eq(dailyPricing.id, request.id))
        .limit(1);

      if (!existing || existing.length === 0) {
        throw new NotFoundError('Daily pricing not found');
      }

      const updateData: any = {
        updatedAt: new Date(),
      };

      // If new file is uploaded
      if (request.fileBuffer && request.filename) {
        // Delete old file from S3
        await S3Service.deleteFile(existing[0].s3Key);

        // Upload new file
        const s3Key = S3Service.generateReportKey(
          existing[0].createdBy,
          'daily-pricing',
          request.filename
        );

        const { key, url } = await S3Service.uploadFile(
          s3Key,
          request.fileBuffer,
          'application/pdf'
        );

        updateData.filename = request.filename;
        updateData.s3Key = key;
        updateData.s3Url = url;
      }

      // Update filename only if provided without file
      if (request.filename && !request.fileBuffer) {
        updateData.filename = request.filename;
      }

      const [updated] = await db
        .update(dailyPricing)
        .set(updateData)
        .where(eq(dailyPricing.id, request.id))
        .returning();

      logger.info('Daily pricing updated', {
        id: request.id,
        filename: request.filename,
      });

      return this.mapToResponse(updated);
    } catch (error) {
      logger.error('Failed to update daily pricing', {
        id: request.id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error instanceof AppError
        ? error
        : new AppError('Failed to update daily pricing', 500);
    }
  }

  /**
   * Delete daily pricing
   */
  static async delete(id: string): Promise<void> {
    try {
      // Get the pricing to delete file from S3
      const existing = await db
        .select()
        .from(dailyPricing)
        .where(eq(dailyPricing.id, id))
        .limit(1);

      if (!existing || existing.length === 0) {
        throw new NotFoundError('Daily pricing not found');
      }

      // Delete from S3
      await S3Service.deleteFile(existing[0].s3Key);

      // Delete from database
      await db.delete(dailyPricing).where(eq(dailyPricing.id, id));

      logger.info('Daily pricing deleted', { id });
    } catch (error) {
      logger.error('Failed to delete daily pricing', {
        id,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw error instanceof AppError
        ? error
        : new AppError('Failed to delete daily pricing', 500);
    }
  }

  /**
   * List all daily pricing with filters
   */
  static async list(
    options: DailyPricingFilterOptions
  ): Promise<DailyPricingListResponse> {
    const {
      page = 1,
      limit = 10,
      startDate,
      endDate,
      sortOrder = 'desc',
    } = options;

    const offset = (page - 1) * limit;

    // Build where conditions
    const conditions = [];

    if (startDate) {
      conditions.push(gte(dailyPricing.dateOfUpload, startDate));
    }

    if (endDate) {
      conditions.push(lte(dailyPricing.dateOfUpload, endDate));
    }

    const whereClause =
      conditions.length > 0 ? and(...conditions) : undefined;

    // Get total count
    const [{ total }] = await db
      .select({ total: count() })
      .from(dailyPricing)
      .where(whereClause);

    // Get paginated data
    const results = await db
      .select({
        pricing: dailyPricing,
        user: {
          id: users.id,
          email: users.email,
          businessName: users.businessName,
        },
      })
      .from(dailyPricing)
      .leftJoin(users, eq(dailyPricing.createdBy, users.id))
      .where(whereClause)
      .orderBy(
        sortOrder === 'desc'
          ? desc(dailyPricing.dateOfUpload)
          : asc(dailyPricing.dateOfUpload)
      )
      .limit(limit)
      .offset(offset);

    const data = results.map(({ pricing, user }) => ({
      ...this.mapToResponse(pricing),
      createdByUser: user ?? undefined,
    }));

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Map database record to response
   */
  private static mapToResponse(pricing: any): DailyPricingResponse {
    return {
      id: pricing.id,
      filename: pricing.filename,
      s3Key: pricing.s3Key,
      s3Url: pricing.s3Url,
      dayOfUpload: pricing.dayOfUpload,
      dateOfUpload: pricing.dateOfUpload,
      createdBy: pricing.createdBy,
      createdAt: pricing.createdAt,
      updatedAt: pricing.updatedAt,
    };
  }
}