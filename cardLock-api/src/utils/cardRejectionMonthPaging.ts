// src/utils/cardRejectionMonthPaging.ts
import { WexRejectTransactionService } from '../services/soapService/reports/getTranRejects/rejectTransactionService.js';
import type { EnrichedRejectTransaction } from '../services/soapService/cardManagement/getCardRejectTrans/getCardRejectTrans.interface.js';
import { logger } from '../config/logger.js';

/**
 * Fetch card rejection transactions month-by-month, up to a limit and max 1 year lookback.
 * Dates must be in ISO 8601 UTC format (e.g., 2025-09-01T00:00:00Z)
 */
export async function fetchCardRejectionsWithMonthPaging({
  cardNumber,
  initialStartDate,
  initialEndDate,
  limit = 10,
}: {
  cardNumber: string;
  initialStartDate: string; // ISO string, UTC
  initialEndDate: string;   // ISO string, UTC
  limit: number;
}): Promise<EnrichedRejectTransaction[]> {
  const results: EnrichedRejectTransaction[] = [];
  const seen = new Set<string>();
  let currentStart = new Date(initialStartDate);
  let currentEnd = new Date(initialEndDate);
  let monthsFetched = 0;
  const maxMonths = 12;

  // Always work in UTC
  function toUtcDate(date: Date) {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0));
  }

  // Helper to get the first day of the previous month
  function getPrevMonthRange(date: Date) {
    const prevMonthEnd = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 0, 23, 59, 59, 999));
    const prevMonthStart = new Date(Date.UTC(prevMonthEnd.getUTCFullYear(), prevMonthEnd.getUTCMonth(), 1, 0, 0, 0, 0));
    return { start: prevMonthStart, end: prevMonthEnd };
  }

  while (results.length < limit && monthsFetched < maxMonths) {
    // Fetch for this month
    logger.info('Fetching card rejections for month', {
      cardNumber: cardNumber.substring(0, 10) + '...',
      start: currentStart.toISOString(),
      end: currentEnd.toISOString(),
    });
    const response = await WexRejectTransactionService.getRejectTransactions(
      currentStart.toISOString(),
      currentEnd.toISOString(),
      cardNumber
    );
    if (!response.success || !response.rejects?.length) break;
    for (const r of response.rejects) {
      // Unique key: tranDate+invoice+cardNum
      const key = `${r.tranDate}|${r.invoice}|${r.cardNum}`;
      if (!seen.has(key)) {
        seen.add(key);
        results.push({
          date: r.tranDate,
          invoice: r.invoice,
          locationId: r.locId,
          locationName: r.locName,
          city: r.locCity,
          stateProvince: r.locState,
          errorCode: r.errorCode,
          errorDescription: r.errorDesc,
          unit: r.unit || '',
          driverId: '', // Will be enriched later if needed
          driverName: '',
        });
        if (results.length >= limit) break;
      }
    }
    if (results.length >= limit) break;
    // Move to previous month
    monthsFetched++;
    const prev = getPrevMonthRange(currentStart);
    currentStart = prev.start;
    currentEnd = prev.end;
  }
  // Sort results latest to oldest (by date desc)
  results.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return results.slice(0, limit);
}
