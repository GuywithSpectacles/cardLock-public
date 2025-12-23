// src/services/soapService/reports/getTranRejects/rejectTransactionService.ts

import { SoapIntegrationService } from '../../soapService.js';
import { GetTranRejectsService } from './getTranRejects.soap.service.js';
import { GetTranRejectsResponse } from './getTranRejects.soap.interface.js';
import { logger } from '../../../../config/logger.js';
import { AppError } from '../../../../middleware/errorHandler.js';

export class WexRejectTransactionService {
  /**
   * Fetch reject transactions with automatic session management
   */
  static async getRejectTransactions(
    startDate: string,
    endDate: string,
    cardNum?: string,
    invoice?: string,
    locationId?: string
  ): Promise<GetTranRejectsResponse> {
    return await SoapIntegrationService.executeWithValidSession(
      async (clientId) => {
        return await GetTranRejectsService.getTranRejects(
          clientId,
          startDate,
          endDate,
          cardNum,
          invoice,
          locationId
        );
      },
      'GetTranRejects'
    );
  }

  /**
   * Get reject transactions by date range with validation
   */
  static async getRejectTransactionsByDateRange(
    startDate: string | Date,
    endDate: string | Date,
    cardNumber?: string,
    invoice?: string,
    locationId?: string
  ): Promise<GetTranRejectsResponse> {
    const start = typeof startDate === 'string' ? new Date(startDate) : startDate;
    const end = typeof endDate === 'string' ? new Date(endDate) : endDate;

    // Validate dates
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      throw new AppError('Invalid date format', 400);
    }

    if (start > end) {
      throw new AppError('Start date must be before end date', 400);
    }

    // Check if date range is too large (max 90 days)
    const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    if (daysDiff > 90) {
      throw new AppError('Date range cannot exceed 90 days', 400);
    }

    // Format dates to YYYY-MM-DD format (simpler format that WEX might expect)
    const formatDate = (date: Date): string => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    const startDateFormatted = formatDate(start);
    const endDateFormatted = formatDate(end);

    logger.info('Formatted dates for getTranRejects', {
      original: { startDate, endDate },
      formatted: { startDateFormatted, endDateFormatted },
    });

    return await this.getRejectTransactions(
      startDateFormatted,
      endDateFormatted,
      cardNumber,
      invoice,
      locationId
    );
  }
}