// src/services/soapService/cardManagement/cardStatusHistory/cardStatusHistoryService.ts

import { db } from '../../../../database/index.js';
import { cardStatusHistory } from '../../../../database/schemas/cardStatusHistory.schema.js';
import { logger } from '../../../../config/logger.js';
import { AppError } from '../../../../middleware/errorHandler.js';
import { and, eq, gte, lte, desc } from 'drizzle-orm';
import type {
  GetCardStatusHistoryRequest,
  GetCardStatusHistoryResponse,
  CardStatusHistoryRecord,
} from './cardStatusHistory.interface.js';
import type { CardStatus } from '../updateCardStatus/updateCardStatus.interface.js';

export class CardStatusHistoryService {
  /**
   * Get card status history with optional date range filter
   */
  static async getStatusHistory(
    request: GetCardStatusHistoryRequest
  ): Promise<GetCardStatusHistoryResponse> {
    try {
      const { cardNumber, startDate, endDate } = request;

      logger.info('Fetching card status history', {
        cardNumber: cardNumber.substring(0, 10) + '...',
        dateRange: startDate && endDate ? { startDate, endDate } : 'all',
      });

      // Build where conditions
      const conditions = [eq(cardStatusHistory.cardNumber, cardNumber)];

      if (startDate) {
        conditions.push(gte(cardStatusHistory.updatedOn, new Date(startDate)));
      }

      if (endDate) {
        // Set end date to end of day (23:59:59)
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999);
        conditions.push(lte(cardStatusHistory.updatedOn, endDateTime));
      }

      // Fetch history records
      const history = await db
        .select()
        .from(cardStatusHistory)
        .where(and(...conditions))
        .orderBy(desc(cardStatusHistory.updatedOn));

      logger.info('Card status history retrieved', {
        cardNumber: cardNumber.substring(0, 10) + '...',
        count: history.length,
      });

      return {
        success: true,
        cardNumber,
        history: history as CardStatusHistoryRecord[],
        totalCount: history.length,
      };
    } catch (error) {
      logger.error('Failed to fetch card status history', {
        cardNumber: request.cardNumber.substring(0, 10) + '...',
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      throw new AppError('Failed to fetch card status history', 500);
    }
  }

  /**
   * Log status change to database
   */
  static async logStatusChange(
    cardNumber: string,
    previousStatus: CardStatus,
    currentStatus: CardStatus,
    userId: string,
    userName: string
  ): Promise<void> {
    try {
      await db.insert(cardStatusHistory).values({
        cardNumber,
        previousStatus,
        currentStatus,
        updatedOn: new Date(),
        userId,
        userName,
      });

      logger.info('Status change logged to database', {
        cardNumber: cardNumber.substring(0, 10) + '...',
        previousStatus,
        currentStatus,
        userId,
      });
    } catch (error) {
      // Log error but don't throw - logging failure shouldn't break status update
      logger.error('Failed to log status change', {
        cardNumber: cardNumber.substring(0, 10) + '...',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}