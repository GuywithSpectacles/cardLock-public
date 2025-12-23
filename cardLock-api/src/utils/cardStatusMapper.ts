// src/utils/cardStatusMapper.ts
// COMPLETE VERSION: All columns from your specification

import { CardStatusData } from '../services/soapService/reports/cardStatus/cardStatusService.js';
import { Policy } from '../services/soapService/reports/getPolicyDescriptions/getPolicyDescriptions.soap.interface.js';
import { CarrierInfo } from '../services/soapService/reports/getCarrierInfo/getCarrierInfo.soap.interface.js';
import { CardLimit } from '../services/soapService/reports/getCardV2/getCardV2.soap.interface.js';
import { logger } from '../config/logger.js';

export interface CardStatusFilterOptions {
  status?: string;
  includeLastUsage?: boolean;
  includeSmartFundsBalance?: boolean;
  additionalPrompts?: string[];
}

export interface CardStatusRow {
  'Card Number': string;
  'Status': string;
  'Policy #': number;
  'Infos Source': string;
  'Driver ID': string;
  'Driver Name': string;
  'X-Ref': string;
  'Payr-Status': string;
  'Override': number;
  'Limit Source': string;
  'Card Cash Advance': number;
  'Card Hours': number;
  'Card Min Hours': number;
  'Policy Cash Advance': number;
  'Hand Enter': string;
  'Day Of Week': string;
  'Last Used Date/Time': string;
  'Smart Funds Balance': number;
  'Expire Date': string;
  'Carrier ID': string;
  'Carrier Name': string;
}

export interface CardStatusReportData {
  carrierName: string;
  carrierId: string;
  status: string;
  totalRecords: number;
  cards: CardStatusRow[];
}

/**
 * Get column names for Card Status report
 */
export function getCardStatusColumns(): string[] {
  return [
    'Card Number',
    'Status',
    'Policy #',
    'Infos Source',
    'Driver ID',
    'Driver Name',
    'X-Ref',
    'Payr-Status',
    'Override',
    'Limit Source',
    'Card Cash Advance',
    'Card Hours',
    'Card Min Hours',
    'Policy Cash Advance',
    'Hand Enter',
    'Day Of Week',
    'Last Used Date/Time',
    'Smart Funds Balance',
    'Expire Date',
    'Carrier ID',
    'Carrier Name',
  ];
}

/**
 * Create an empty row with default values
 */
export function createEmptyCardStatusRow(): CardStatusRow {
  return {
    'Card Number': '',
    'Status': '',
    'Policy #': 0,
    'Infos Source': '',
    'Driver ID': '',
    'Driver Name': '',
    'X-Ref': '',
    'Payr-Status': '',
    'Override': 0,
    'Limit Source': '',
    'Card Cash Advance': 0,
    'Card Hours': 0,
    'Card Min Hours': 0,
    'Policy Cash Advance': 0,
    'Hand Enter': '',
    'Day Of Week': '',
    'Last Used Date/Time': '',
    'Smart Funds Balance': 0,
    'Expire Date': '',
    'Carrier ID': '',
    'Carrier Name': '',
  };
}

/**
 * Transform card status data into report row
 */
export function transformToCardStatusRow(
  cardData: CardStatusData,
  carrierInfo: CarrierInfo | null,
  policyMap: Map<number, Policy>
): CardStatusRow {
  const { cardSummary, cardDetails } = cardData;

  // Get carrier info
  const carrierName = carrierInfo?.name || '';
  const carrierId = carrierInfo?.carrierId || '';

  // Get policy info
  const policy = policyMap.get(cardSummary.policyNumber);

  // Find cash advance limit from card details
  let cardCashAdvance = 0;
  let cardHours = 0;
  let cardMinHours = 0;

  if (cardDetails?.limits) {
    const cashLimit = cardDetails.limits.find(
      (limit: CardLimit) => limit.category.toUpperCase() === 'CASH'
    );
    if (cashLimit) {
      cardCashAdvance = cashLimit.limit || 0;
      cardHours = cashLimit.hours || 0;
      cardMinHours = cashLimit.minHours || 0;
    }
  }

  // Policy cash advance - would need to come from policy limits (not available in current API)
  const policyCashAdvance = 0;

  // Day of Week - not available in current API, default to empty
  const dayOfWeek = '';

  // Last Used Date/Time - from card details header
  const lastUsedDateTime = cardDetails?.header?.lastUsedDate || '';

  // Smart Funds Balance - not available in current API, default to 0
  const smartFundsBalance = 0;

  // Expire Date - not available in current API, default to empty
  const expireDate = '';

  return {
    'Card Number': cardSummary.cardNumber.trim(),
    'Status': cardSummary.status,
    'Policy #': cardSummary.policyNumber,
    'Infos Source': cardSummary.infosrc,
    'Driver ID': cardSummary.driverId,
    'Driver Name': cardSummary.driverName,
    'X-Ref': cardSummary.companyXref,
    'Payr-Status': cardSummary.payrollStatus,
    'Override': cardSummary.override ? 1 : 0,
    'Limit Source': cardDetails?.header?.limitSource || '',
    'Card Cash Advance': cardCashAdvance,
    'Card Hours': cardHours,
    'Card Min Hours': cardMinHours,
    'Policy Cash Advance': policyCashAdvance,
    'Hand Enter': cardDetails?.header?.handEnter || '',
    'Day Of Week': dayOfWeek,
    'Last Used Date/Time': lastUsedDateTime,
    'Smart Funds Balance': smartFundsBalance,
    'Expire Date': expireDate,
    'Carrier ID': carrierId,
    'Carrier Name': carrierName,
  };
}

/**
 * Generate complete Card Status report
 */
export async function generateCardStatusReport(
  cardDataMap: Map<string, CardStatusData>,
  carrierInfo: CarrierInfo | null,
  policyMap: Map<number, Policy>,
  statusFilter?: string
): Promise<CardStatusReportData> {
  logger.info('Generating Card Status report', {
    totalCards: cardDataMap.size,
    statusFilter,
    carrierName: carrierInfo?.name,
  });

  const rows: CardStatusRow[] = [];

  if (cardDataMap.size === 0) {
    logger.info('No cards found for Card Status report');
    return {
      carrierName: carrierInfo?.name || '',
      carrierId: carrierInfo?.carrierId || '',
      status: statusFilter || 'All',
      totalRecords: 0,
      cards: rows,
    };
  }

  cardDataMap.forEach((cardData) => {
    try {
      const row = transformToCardStatusRow(
        cardData,
        carrierInfo,
        policyMap
      );
      rows.push(row);
    } catch (error) {
      logger.error('Failed to transform card data to row', {
        cardNumber: cardData.cardSummary.cardNumber,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  logger.info('Card Status report generated', {
    totalRows: rows.length,
  });

  return {
    carrierName: carrierInfo?.name || '',
    carrierId: carrierInfo?.carrierId || '',
    status: statusFilter || 'All',
    totalRecords: rows.length,
    cards: rows,
  };
}

/**
 * Generate empty CSV structure (for when no data found)
 */
export function generateEmptyCardStatusCSV(): string {
  const columns = getCardStatusColumns();
  return columns.join(',') + '\n';
}