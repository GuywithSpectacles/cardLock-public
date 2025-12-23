// src/utils/inclusiveCanadianFuelTaxMapper.ts

import { Transaction } from '../services/soapService/reports/getMCTransExtLocV2/getMCTransExtLocV2.soap.interface.js';
import { logger } from '../config/logger.js';

export interface InclusiveCanadianFuelTaxRow {
  unit: string;
  locationName: string;
  state: string;
  city: string;
  invoice: string;
  cardNumber: string;
  postDate: string;
  tranDate: string;
  product: string;
  ppu: number;
  volume: number;
  amount: number;
  totalExcise: number;
  provSls: number; // Provincial Sales
  provRd: number; // Provincial Road
  gstHstFnt: number; // GST/HST/FNT
  pct: number; // Provincial Carbon Tax
  vtt: number; // Vehicle Transit Tax
  cap: number; // Carbon Tax
  pst: number; // Provincial Sales Tax
  ftr: number; // Fuel Tax Rate
}

export interface InclusiveCanadianFuelTaxByState {
  state: string;
  transactions: InclusiveCanadianFuelTaxRow[];
  totals: {
    volume: number;
    amount: number;
    totalExcise: number;
    provSls: number;
    provRd: number;
    gstHstFnt: number;
    pct: number;
    vtt: number;
    cap: number;
    pst: number;
    ftr: number;
  };
}

export interface InclusiveCanadianFuelTaxReportData {
  carrierName: string;
  startDate: string;
  endDate: string;
  fuelType: string;
  carrierId: string;
  contractId: string;
  currency: string;
  state: string;
  totalRecords: number;
  byState: InclusiveCanadianFuelTaxByState[];
  grandTotals: {
    volume: number;
    amount: number;
    totalExcise: number;
    provSls: number;
    provRd: number;
    gstHstFnt: number;
    pct: number;
    vtt: number;
    cap: number;
    pst: number;
    ftr: number;
  };
}

export interface InclusiveCanadianFuelTaxFilterOptions {
  country: 'Canada'; // Always Canada
  currency: 'CAD'; // Always CAD
  productType?: string;
  contract?: string;
  state?: string;
}

/**
 * Get unit from transaction infos
 */
function getUnit(transaction: Transaction): string {
  const unitInfo = transaction.infos.find((info) => info.type === 'UNIT');
  return unitInfo?.value || '';
}

/**
 * Calculate Canadian-specific taxes
 */
function calculateCanadianTaxes(transaction: Transaction) {
  let totalExcise = 0;
  let provSls = 0;
  let provRd = 0;
  let gstHstFnt = 0;
  let pct = 0;
  let vtt = 0;
  let cap = 0;
  let pst = 0;
  let ftr = 0;

  // Calculate from line items
  transaction.lineItems.forEach((item) => {
    item.lineTaxes.forEach((tax) => {
      const taxCode = tax.taxCode.toUpperCase();
      const amount = tax.grossNetFlag === 'N' ? tax.amount : 0;

      switch (taxCode) {
        case 'VTT': // Vehicle Transit Tax
          vtt += amount;
          break;
        case 'CAP': // Carbon Tax
          cap += amount;
          break;
        case 'PST': // Provincial Sales Tax
          pst += amount;
          break;
        case 'FTR': // Fuel Tax Rate
          ftr += amount;
          break;
        case 'GST': // Goods and Services Tax
        case 'HST': // Harmonized Sales Tax
        case 'FNT': // Federal Net Tax
          gstHstFnt += amount;
          break;
        case 'PCT': // Provincial Carbon Tax
          pct += amount;
          break;
        case 'PFT': // Provincial Fuel Tax (could be Prov Sls)
          provSls += amount;
          break;
        case 'FET': // Federal Excise Tax
        case 'FED': // Federal Tax
          totalExcise += amount;
          break;
      }
    });
  });

  // Also check transaction-level taxes
  transaction.transTaxes.forEach((tax) => {
    const taxCode = tax.taxCode.toUpperCase();
    const amount = tax.grossNetFlag === 'N' ? tax.amount : 0;

    switch (taxCode) {
      case 'VTT':
        vtt += amount;
        break;
      case 'CAP':
        cap += amount;
        break;
      case 'PST':
        pst += amount;
        break;
      case 'FTR':
        ftr += amount;
        break;
      case 'GST':
      case 'HST':
      case 'FNT':
        gstHstFnt += amount;
        break;
      case 'PCT':
        pct += amount;
        break;
      case 'PFT':
        provSls += amount;
        break;
      case 'FET':
      case 'FED':
        totalExcise += amount;
        break;
    }
  });

  return {
    totalExcise,
    provSls,
    provRd,
    gstHstFnt,
    pct,
    vtt,
    cap,
    pst,
    ftr,
  };
}

/**
 * Transform transaction to Inclusive Canadian Fuel Tax row
 */
export function transformToInclusiveCanadianFuelTaxRow(
  transaction: Transaction
): InclusiveCanadianFuelTaxRow {
  const unit = getUnit(transaction);

  // Calculate totals from all line items
  const totalVolume = transaction.lineItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );
  const totalAmount = transaction.fundedTotal;

  // Calculate average PPU (weighted)
  const avgPPU = totalVolume > 0 ? totalAmount / totalVolume : 0;

  // Get product (first line item's category)
  const product = transaction.lineItems[0]?.category || '';

  // Calculate Canadian taxes
  const taxes = calculateCanadianTaxes(transaction);

  return {
    unit,
    locationName: transaction.locationName,
    state: transaction.locationState,
    city: transaction.locationCity,
    invoice: transaction.invoice,
    cardNumber: transaction.cardNumber,
    postDate: new Date(transaction.POSDate).toISOString().split('T')[0],
    tranDate: new Date(transaction.transactionDate)
      .toISOString()
      .split('T')[0],
    product,
    ppu: avgPPU,
    volume: totalVolume,
    amount: totalAmount,
    totalExcise: taxes.totalExcise,
    provSls: taxes.provSls,
    provRd: taxes.provRd,
    gstHstFnt: taxes.gstHstFnt,
    pct: taxes.pct,
    vtt: taxes.vtt,
    cap: taxes.cap,
    pst: taxes.pst,
    ftr: taxes.ftr,
  };
}

/**
 * Apply filters to transactions
 */
export function applyInclusiveCanadianFuelTaxFilters(
  transactions: Transaction[],
  filters: InclusiveCanadianFuelTaxFilterOptions
): Transaction[] {
  let filtered = [...transactions];

  // Filter by Canada ONLY (country code 67)
  filtered = filtered.filter((t) => t.locationCountry === 67);

  // Filter by CAD currency ONLY
  filtered = filtered.filter((t) => t.billingCurrency === 'CAD');

  // Filter by product type
  if (filters.productType && filters.productType !== 'All Fuel Products') {
    filtered = filtered.filter((t) =>
      t.lineItems.some((item) => {
        const category = item.category.toUpperCase();
        const productType = filters.productType!.toUpperCase();

        // Handle special cases
        if (productType === 'ALL DIESEL PRODUCTS') {
          return (
            category.includes('ULSD') ||
            category.includes('DIESEL') ||
            category.includes('DSL')
          );
        }

        // Extract product code from format like "ULSD - ULTRA LOW SULFUR DIESEL"
        const productCode = productType.split(' - ')[0].trim();
        return category === productCode || category.includes(productCode);
      })
    );
  }

  // Filter by contract
  if (filters.contract && filters.contract !== 'All Contracts') {
    // Extract contract ID from "8655 - SIGNATURE FUEL DISTRIBUTORS" format
    const contractId = parseInt(filters.contract.split(' - ')[0]);
    filtered = filtered.filter((t) => t.contractId === contractId);
  }

  // Filter by Canadian province/state
  if (filters.state && filters.state !== 'ALL') {
    // Map full state names to abbreviations
    const canadianStateAbbreviations: Record<string, string> = {
      Alberta: 'AB',
      'British Columbia': 'BC',
      Manitoba: 'MB',
      'New Brunswick': 'NB',
      Newfoundland: 'NL',
      'Northwest Territories': 'NT',
      'Nova Scotia': 'NS',
      Nunavut: 'NU',
      Ontario: 'ON',
      'Prince Edward Island': 'PE',
      Quebec: 'QC',
      Saskatchewan: 'SK',
      Yukon: 'YT',
    };

    const stateAbbr =
      canadianStateAbbreviations[filters.state] || filters.state;
    filtered = filtered.filter((t) => t.locationState === stateAbbr);
  }

  return filtered;
}

/**
 * Generate Inclusive Canadian Fuel Tax report
 */
export function generateInclusiveCanadianFuelTaxReport(
  transactions: Transaction[],
  filters: InclusiveCanadianFuelTaxFilterOptions,
  startDate: string,
  endDate: string
): InclusiveCanadianFuelTaxReportData {
  // Apply filters
  const filteredTransactions = applyInclusiveCanadianFuelTaxFilters(
    transactions,
    filters
  );

  logger.info('Generating Inclusive Canadian Fuel Tax report', {
    totalTransactions: transactions.length,
    filteredTransactions: filteredTransactions.length,
    filters,
  });

  // Transform to rows
  const rows = filteredTransactions.map(transformToInclusiveCanadianFuelTaxRow);

  // Group by state
  const byStateMap = new Map<string, InclusiveCanadianFuelTaxRow[]>();

  rows.forEach((row) => {
    if (!byStateMap.has(row.state)) {
      byStateMap.set(row.state, []);
    }
    byStateMap.get(row.state)!.push(row);
  });

  // Calculate state totals
  const byState: InclusiveCanadianFuelTaxByState[] = Array.from(
    byStateMap.entries()
  ).map(([state, stateRows]) => {
    const totals = stateRows.reduce(
      (acc, row) => ({
        volume: acc.volume + row.volume,
        amount: acc.amount + row.amount,
        totalExcise: acc.totalExcise + row.totalExcise,
        provSls: acc.provSls + row.provSls,
        provRd: acc.provRd + row.provRd,
        gstHstFnt: acc.gstHstFnt + row.gstHstFnt,
        pct: acc.pct + row.pct,
        vtt: acc.vtt + row.vtt,
        cap: acc.cap + row.cap,
        pst: acc.pst + row.pst,
        ftr: acc.ftr + row.ftr,
      }),
      {
        volume: 0,
        amount: 0,
        totalExcise: 0,
        provSls: 0,
        provRd: 0,
        gstHstFnt: 0,
        pct: 0,
        vtt: 0,
        cap: 0,
        pst: 0,
        ftr: 0,
      }
    );

    return {
      state,
      transactions: stateRows,
      totals,
    };
  });

  // Sort by state name
  byState.sort((a, b) => a.state.localeCompare(b.state));

  // Calculate grand totals
  const grandTotals = byState.reduce(
    (acc, stateData) => ({
      volume: acc.volume + stateData.totals.volume,
      amount: acc.amount + stateData.totals.amount,
      totalExcise: acc.totalExcise + stateData.totals.totalExcise,
      provSls: acc.provSls + stateData.totals.provSls,
      provRd: acc.provRd + stateData.totals.provRd,
      gstHstFnt: acc.gstHstFnt + stateData.totals.gstHstFnt,
      pct: acc.pct + stateData.totals.pct,
      vtt: acc.vtt + stateData.totals.vtt,
      cap: acc.cap + stateData.totals.cap,
      pst: acc.pst + stateData.totals.pst,
      ftr: acc.ftr + stateData.totals.ftr,
    }),
    {
      volume: 0,
      amount: 0,
      totalExcise: 0,
      provSls: 0,
      provRd: 0,
      gstHstFnt: 0,
      pct: 0,
      vtt: 0,
      cap: 0,
      pst: 0,
      ftr: 0,
    }
  );

  // Get carrier name and metadata
  const firstTransaction = filteredTransactions[0];
  const carrierName = firstTransaction?.carrierId || '';
  const carrierId = firstTransaction?.carrierId || '';
  const contractId = firstTransaction?.contractId.toString() || '';

  return {
    carrierName,
    startDate,
    endDate,
    fuelType: filters.productType || 'All Diesel Products',
    carrierId,
    contractId,
    currency: 'CAD',
    state: filters.state || 'ALL',
    totalRecords: rows.length,
    byState,
    grandTotals,
  };
}