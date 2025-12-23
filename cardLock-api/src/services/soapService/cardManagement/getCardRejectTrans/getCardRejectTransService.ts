// src/services/soapService/cardManagement/getCardRejectTrans/getCardRejectTransService.ts

import { WexRejectTransactionService } from '../../reports/getTranRejects/rejectTransactionService.js';
import { WexCardSummaryService } from '../../reports/getCardSummaries/cardSummaryService.js';
import { logger } from '../../../../config/logger.js';
import { AppError } from '../../../../middleware/errorHandler.js';
import { fetchCardRejectionsWithMonthPaging } from '../../../../utils/cardRejectionMonthPaging.js';
import type {
  GetCardRejectTransRequest,
  GetCardRejectTransResponse,
  EnrichedRejectTransaction,
} from './getCardRejectTrans.interface.js';

export class GetCardRejectTransService {
  /**
   * Get card rejection transactions with driver info enrichment
   * Flow: getTranRejects (filtered by card) → getCardSummaries → enrich data
   */
  static async getCardRejections(
    request: GetCardRejectTransRequest
  ): Promise<GetCardRejectTransResponse> {
    const { cardNumber, limit = 1, startDate, endDate } = request;

    // If no startDate/endDate, use current month as default
    let initialStart: Date;
    let initialEnd: Date;
    if (!startDate && !endDate) {
      const now = new Date();
      initialStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0));
      initialEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));
    } else {
      initialStart = startDate ? new Date(startDate) : new Date();
      initialStart.setUTCDate(1);
      initialStart.setUTCHours(0, 0, 0, 0);
      initialEnd = endDate
        ? new Date(endDate)
        : new Date(Date.UTC(initialStart.getUTCFullYear(), initialStart.getUTCMonth() + 1, 0, 23, 59, 59, 999));
    }

    const rejections = await fetchCardRejectionsWithMonthPaging({
      cardNumber,
      initialStartDate: initialStart.toISOString(),
      initialEndDate: initialEnd.toISOString(),
      limit,
    });

    return {
      success: true,
      cardNumber,
      rejections,
      totalCount: rejections.length,
      message: rejections.length === 0 ? 'No rejections found' : undefined,
    };
  }
}