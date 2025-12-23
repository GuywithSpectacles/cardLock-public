// src/utils/dealerTransactionMapper.ts

import {
  Transaction,
  LineItem,
} from '../services/soapService/reports/getMCTransExtLocV2/getMCTransExtLocV2.soap.interface.js';
import { logger } from '../config/logger.js';

export interface DealerTransactionRow {
  cardNumber: string;
  ticketNumber: string;
  unit: string;
  productCode: string;
  contractId: number;
  posDate: string;
  odometer: string;
  address: string;
  quantity: number;
  basePPU: number;
  fetRate: number;
  pftRate: number;
  netPPU: number;
  gstHstFnt: number;
  netAmount: number;
  locationNumber: string;
  transactionDate: string;
  city: string;
  province: string;
  accountNumber: string;
  customerField: string;
  mftRate: number;
  carbonTaxRate: number;
  pstAmount: number;
  currency: string;
  posTime: string;
  policy: string;
  policyDescription: string;
}

export interface DealerTransactionFilterOptions {
  showFullCardNumber?: boolean;
  currency?: 'CAD' | 'USD' | 'MXN' | 'MULTI';
  contract?: string;
  policy?: string;
  cardNumber?: string;
  locationId?: string;
  unit?: string;
  country?: 'United States' | 'Canada';
  state?: string;
  city?: string;
  sortBy?: 'transactionDate' | 'posDate' | 'cardNumber';
}

// ✅ Helper Functions
function getInfoValue(transaction: Transaction, type: string): string {
  const info = transaction.infos.find((i) => i.type === type);
  return info?.value || '';
}

function getMetaDataValue(transaction: Transaction, typeId: string): string {
  const meta = transaction.metaData.find((m) => m.typeId === typeId);
  return meta?.metaData || '';
}

function getMetaDataDescription(transaction: Transaction, typeId: string): string {
  const meta = transaction.metaData.find((m) => m.typeId === typeId);
  return meta?.description || '';
}

function calculateTaxRate(lineItem: LineItem, taxCode: string): number {
  const tax = lineItem.lineTaxes.find(
    (t) => t.taxCode === taxCode && t.grossNetFlag === 'N'
  );
  if (!tax || lineItem.quantity === 0) return 0;
  return tax.amount / lineItem.quantity;
}

function getTaxAmount(lineItem: LineItem, taxCode: string): number {
  const tax = lineItem.lineTaxes.find(
    (t) => t.taxCode === taxCode && t.grossNetFlag === 'N'
  );
  return tax?.amount || 0;
}

function getGstHstFnt(lineItem: LineItem): number {
  return lineItem.lineTaxes
    .filter(
      (t) =>
        (t.taxCode === 'GST' || t.taxCode === 'HST' || t.taxCode === 'FNT') &&
        t.grossNetFlag === 'N'
    )
    .reduce((sum, t) => sum + t.amount, 0);
}

function formatPosTime(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${hours}${minutes}`; // Format: "0216" for 2:16 AM
}

function formatDate(isoDateTime: string): string {
  const date = new Date(isoDateTime);
  return date.toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: '2-digit',
  }); // Format: "08/06/25"
}

// ✅ Transform Transaction to Dealer Report Rows
export function transformToDealerTransaction(
  transaction: Transaction,
  carrierName?: string // Pass from controller after fetching
): DealerTransactionRow[] {
  // One row per line item
  return transaction.lineItems.map((lineItem) => {
    const fetRate = calculateTaxRate(lineItem, 'FET');
    const pftRate = calculateTaxRate(lineItem, 'PFT');
    const mftRate = calculateTaxRate(lineItem, 'MFT');
    const carbonRate =
      calculateTaxRate(lineItem, 'CAP') || 
      calculateTaxRate(lineItem, 'FFC') ||
      calculateTaxRate(lineItem, 'CARBON');

    // ✅ CORRECTED: Net PPU = Base + all per-unit taxes
    const netPPU = lineItem.ppu + fetRate + pftRate + mftRate + carbonRate;
    
    const gstHstFnt = getGstHstFnt(lineItem);
    const pstAmount = getTaxAmount(lineItem, 'PST');

    return {
      cardNumber: transaction.cardNumber,
      ticketNumber: transaction.invoice, // ✅ CORRECTED: Use invoice not arNumber
      unit: getInfoValue(transaction, 'UNIT'),
      productCode: lineItem.fuelType,
      contractId: transaction.contractId,
      posDate: formatDate(transaction.POSDate),
      odometer: getInfoValue(transaction, 'ODRD'),
      address: transaction.locationAddress,
      quantity: lineItem.quantity,
      basePPU: lineItem.ppu,
      fetRate,
      pftRate,
      netPPU,
      gstHstFnt, // ✅ ADDED: GST/HST/FNT column
      netAmount: lineItem.amount, // ✅ CORRECTED: Use amount not retailAmount
      locationNumber: transaction.locationId,
      transactionDate: formatDate(transaction.transactionDate),
      city: transaction.locationCity,
      province: transaction.locationState,
      accountNumber: transaction.arNumber, // ✅ CORRECTED: arNumber is account number
      customerField: carrierName || transaction.carrierId, // ✅ Use fetched carrier name
      mftRate,
      carbonTaxRate: carbonRate,
      pstAmount,
      currency: transaction.billingCurrency,
      posTime: formatPosTime(transaction.POSDate),
      policy: getMetaDataValue(transaction, 'CPOL'),
      policyDescription: getMetaDataDescription(transaction, 'CPOL'),
    };
  });
}

// ✅ Apply Filters
export function applyDealerFilters(
  transactions: Transaction[],
  filters: DealerTransactionFilterOptions
): Transaction[] {
  let filtered = [...transactions];

  // Currency filter
  if (filters.currency && filters.currency !== 'MULTI') {
    filtered = filtered.filter((t) => t.billingCurrency === filters.currency);
  }

  // Contract filter
  if (filters.contract && filters.contract !== 'All Contracts') {
    const contractId = parseInt(filters.contract.split(' - ')[0]);
    filtered = filtered.filter((t) => t.contractId === contractId);
  }

  // Policy filter
  if (filters.policy) {
    filtered = filtered.filter((t) => {
      const policy = t.metaData.find((m) => m.typeId === 'CPOL');
      return policy?.metaData === filters.policy;
    });
  }

  // Card number filter
  if (filters.cardNumber) {
    filtered = filtered.filter((t) =>
      t.cardNumber.includes(filters.cardNumber!)
    );
  }

  // Location ID filter
  if (filters.locationId) {
    filtered = filtered.filter((t) => t.locationId === filters.locationId);
  }

  // Unit filter
  if (filters.unit) {
    filtered = filtered.filter((t) => {
      const unit = t.infos.find((i) => i.type === 'UNIT');
      return unit?.value === filters.unit;
    });
  }

  // Country filter
  if (filters.country) {
    const countryCode = filters.country === 'Canada' ? 67 : 1;
    filtered = filtered.filter((t) => t.locationCountry === countryCode);
  }

  // State filter
  if (filters.state) {
    filtered = filtered.filter((t) => t.locationState === filters.state);
  }

  // City filter
  if (filters.city) {
    filtered = filtered.filter((t) =>
      t.locationCity.toLowerCase().includes(filters.city!.toLowerCase())
    );
  }

  return filtered;
}

// ✅ Sort Dealer Transactions
export function sortDealerTransactions(
  rows: DealerTransactionRow[],
  sortBy: 'transactionDate' | 'posDate' | 'cardNumber'
): DealerTransactionRow[] {
  const sorted = [...rows];

  switch (sortBy) {
    case 'transactionDate':
      return sorted.sort(
        (a, b) =>
          new Date(a.transactionDate).getTime() -
          new Date(b.transactionDate).getTime()
      );
    case 'posDate':
      return sorted.sort(
        (a, b) =>
          new Date(a.posDate).getTime() - new Date(b.posDate).getTime()
      );
    case 'cardNumber':
      return sorted.sort((a, b) => a.cardNumber.localeCompare(b.cardNumber));
    default:
      return sorted;
  }
}

// ✅ Generate Full Report
export async function generateDealerTransactionReport(
  transactions: Transaction[],
  filters: DealerTransactionFilterOptions,
  carrierNameMap: Map<string, string> // Pass carrier names from controller
): Promise<DealerTransactionRow[]> {
  // Apply filters
  const filtered = applyDealerFilters(transactions, filters);

  // Transform to rows
  const rows: DealerTransactionRow[] = [];
  
  filtered.forEach((transaction) => {
    const carrierName = carrierNameMap.get(transaction.carrierId);
    const transactionRows = transformToDealerTransaction(transaction, carrierName);
    rows.push(...transactionRows);
  });

  // Apply sorting
  if (filters.sortBy) {
    return sortDealerTransactions(rows, filters.sortBy);
  }

  return rows;
}