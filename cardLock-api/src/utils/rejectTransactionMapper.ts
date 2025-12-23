// src/utils/rejectTransactionMapper.ts

import { RejectTransaction } from '../services/soapService/reports/getTranRejects/getTranRejects.soap.interface.js';
import { CardSummary } from '../services/soapService/reports/getCardSummaries/getCardSummaries.soap.interface.js';
import { CarrierInfo } from '../services/soapService/reports/getCarrierInfo/getCarrierInfo.soap.interface.js';
import { Policy } from '../services/soapService/reports/getPolicyDescriptions/getPolicyDescriptions.soap.interface.js';
import { logger } from '../config/logger.js';

export interface EnrichedRejectTransaction {
  dateTime: string;
  cardNumber: string;
  invoice: string;
  locationId: string;
  locationName: string;
  locationCity: string;
  state: string;
  errorCode: number;
  errorDescription: string;
  unit: string;
  driverId: string;
  driverName: string;
  policy: number;
  policyName: string;
}

export interface RejectTransactionReportData {
  carrierName: string;
  carrierId: string;
  startDate: string;
  endDate: string;
  totalRecords: number;
  rejects: EnrichedRejectTransaction[];
}

export interface RejectTransactionFilterOptions {
  cardNumber?: string;
  locationId?: string;
  invoice?: string;
  policyNumber?: number;
}

/**
 * Enrich reject transaction with card details
 * CRITICAL: Only use card data if cardNumber matches exactly (after trimming)
 */
export function enrichRejectTransaction(
  reject: RejectTransaction,
  cardMap: Map<string, CardSummary>,
  policyMap: Map<number, Policy>
): EnrichedRejectTransaction {
  // Trim card number to match properly (WEX pads with spaces)
  const trimmedCardNum = reject.cardNum.trim();
  
  // Get card details - MUST match exact card number for data consistency
  const card = cardMap.get(trimmedCardNum);
  
  if (!card) {
    logger.debug(`No card summary found for card number: ${trimmedCardNum}`);
  } else {
    logger.debug(`Found card summary for: ${trimmedCardNum}`, {
      unitNumber: card.unitNumber,
      driverId: card.driverId,
      driverName: card.driverName,
      policyNumber: card.policyNumber,
    });
  }
  
  // Get policy info from card data
  const policy = card ? policyMap.get(card.policyNumber) : null;

  return {
    dateTime: reject.tranDate,
    cardNumber: reject.cardNum,
    invoice: reject.invoice,
    locationId: reject.locId.toString(),
    locationName: reject.locName,
    locationCity: reject.locCity,
    state: reject.locState,
    errorCode: reject.errorCode,
    errorDescription: reject.errorDesc,
    // Use unit from reject API first, fallback to card data
    unit: reject.unit || card?.unitNumber || '',
    // These fields only come from card data
    driverId: card?.driverId || '',
    driverName: card?.driverName || '',
    policy: card?.policyNumber || 0,
    policyName: policy?.description || '',
  };
}

/**
 * Apply filters to enriched reject transactions
 */
export function applyRejectFilters(
  rejects: EnrichedRejectTransaction[],
  filters: RejectTransactionFilterOptions
): EnrichedRejectTransaction[] {
  let filtered = [...rejects];

  // Filter by card number
  if (filters.cardNumber) {
    filtered = filtered.filter((r) => r.cardNumber === filters.cardNumber);
    logger.debug(`Filtered by cardNumber: ${filters.cardNumber}, count: ${filtered.length}`);
  }

  // Filter by location ID
  if (filters.locationId) {
    filtered = filtered.filter((r) => r.locationId === filters.locationId);
    logger.debug(`Filtered by locationId: ${filters.locationId}, count: ${filtered.length}`);
  }

  // Filter by invoice
  if (filters.invoice) {
    filtered = filtered.filter((r) => r.invoice === filters.invoice);
    logger.debug(`Filtered by invoice: ${filters.invoice}, count: ${filtered.length}`);
  }

  // Filter by policy number
  if (filters.policyNumber) {
    filtered = filtered.filter((r) => r.policy === filters.policyNumber);
    logger.debug(`Filtered by policyNumber: ${filters.policyNumber}, count: ${filtered.length}`);
  }

  return filtered;
}

/**
 * Generate Reject Transaction Report
 */
export async function generateRejectTransactionReport(
  rejects: RejectTransaction[],
  cardMap: Map<string, CardSummary>,
  carrierInfo: CarrierInfo | null,
  policyMap: Map<number, Policy>,
  filters: RejectTransactionFilterOptions,
  startDate: string,
  endDate: string
): Promise<RejectTransactionReportData> {
  logger.info('Generating Reject Transaction report', {
    totalRejects: rejects.length,
    filters,
    carrierInfo: carrierInfo ? carrierInfo.name : 'None',
  });

  // Enrich all rejects with card data
  const enrichedRejects = rejects.map((reject) =>
    enrichRejectTransaction(reject, cardMap, policyMap)
  );

  // Apply filters
  const filteredRejects = applyRejectFilters(enrichedRejects, filters);

  logger.info('Reject transactions filtered', {
    totalRejects: rejects.length,
    enrichedRejects: enrichedRejects.length,
    filteredRejects: filteredRejects.length,
  });

  // Use carrier info from getCarrierInfo API
  const carrierName = carrierInfo?.name || '';
  const carrierId = carrierInfo?.carrierId || '';

  return {
    carrierName,
    carrierId,
    startDate,
    endDate,
    totalRecords: filteredRejects.length,
    rejects: filteredRejects,
  };
}