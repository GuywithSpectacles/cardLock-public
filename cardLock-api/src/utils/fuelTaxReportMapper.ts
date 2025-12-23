// src/utils/fuelTaxReportMapper.ts

import { Transaction } from '../services/soapService/reports/getMCTransExtLocV2/getMCTransExtLocV2.soap.interface.js';
import { logger } from '../config/logger.js';

export interface FuelTaxReportRow {
  unit: string;
  locationName: string;
  city: string;
  state: string;
  invoice: string;
  postDate: string;
  tranDate: string;
  ppu: number;
  volume: number;
  amount: number;
  stateTax: number;
  federalTax: number;
}

export interface FuelTaxReportByState {
  state: string;
  transactions: FuelTaxReportRow[];
  totals: {
    volume: number;
    amount: number;
    stateTax: number;
    federalTax: number;
  };
}

export interface FuelTaxReportData {
  carrierName: string;
  startDate: string;
  endDate: string;
  fuelType: string;
  carrierId: string;
  contractId: string;
  currency: string;
  state: string;
  totalRecords: number;
  byState: FuelTaxReportByState[];
  grandTotals: {
    volume: number;
    amount: number;
    stateTax: number;
    federalTax: number;
  };
}

export interface FuelTaxFilterOptions {
  country?: 'United States' | 'Canada';
  currency?: 'CAD' | 'USD';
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
 * Calculate state tax (PFT, VTT, PST, etc.)
 */
function calculateStateTax(transaction: Transaction): number {
  let total = 0;

  // State-level taxes from line items
  transaction.lineItems.forEach((item) => {
    item.lineTaxes.forEach((tax) => {
      const taxCode = tax.taxCode.toUpperCase();
      // Provincial/State taxes (exclude federal GST/HST)
      if (
        taxCode === 'PFT' || // Provincial Fuel Tax
        taxCode === 'VTT' || // Vehicle Transit Tax
        taxCode === 'PST' || // Provincial Sales Tax
        taxCode === 'QST' || // Quebec Sales Tax
        taxCode === 'SFTX' || // State Fuel Tax
        taxCode === 'PCT' || // Provincial Carbon Tax
        taxCode === 'CAP' // Carbon Tax
      ) {
        if (tax.grossNetFlag === 'N') {
          total += tax.amount;
        }
      }
    });
  });

  // State-level taxes from transaction taxes
  transaction.transTaxes.forEach((tax) => {
    const taxCode = tax.taxCode.toUpperCase();
    if (
      taxCode === 'PFT' ||
      taxCode === 'VTT' ||
      taxCode === 'PST' ||
      taxCode === 'QST' ||
      taxCode === 'SFTX' ||
      taxCode === 'PCT' ||
      taxCode === 'CAP'
    ) {
      if (tax.grossNetFlag === 'N') {
        total += tax.amount;
      }
    }
  });

  return total;
}

/**
 * Calculate federal tax (GST, HST, FET)
 */
function calculateFederalTax(transaction: Transaction): number {
  let total = 0;

  // Federal taxes from line items
  transaction.lineItems.forEach((item) => {
    item.lineTaxes.forEach((tax) => {
      const taxCode = tax.taxCode.toUpperCase();
      if (
        taxCode === 'GST' || // Goods and Services Tax (Canada)
        taxCode === 'HST' || // Harmonized Sales Tax (Canada)
        taxCode === 'FET' || // Federal Excise Tax (US)
        taxCode === 'FED' || // Federal Tax
        taxCode === 'FFC' || // Federal Fuel Charge
        taxCode === 'FNT' // Federal Net Tax
      ) {
        if (tax.grossNetFlag === 'N') {
          total += tax.amount;
        }
      }
    });
  });

  // Federal taxes from transaction taxes
  transaction.transTaxes.forEach((tax) => {
    const taxCode = tax.taxCode.toUpperCase();
    if (
      taxCode === 'GST' ||
      taxCode === 'HST' ||
      taxCode === 'FET' ||
      taxCode === 'FED' ||
      taxCode === 'FFC' ||
      taxCode === 'FNT'
    ) {
      if (tax.grossNetFlag === 'N') {
        total += tax.amount;
      }
    }
  });

  return total;
}

/**
 * Transform transaction to fuel tax report row
 */
export function transformToFuelTaxRow(transaction: Transaction): FuelTaxReportRow {
  const unit = getUnit(transaction);
  
  // Calculate totals from all line items
  const totalVolume = transaction.lineItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = transaction.fundedTotal;
  
  // Calculate average PPU (weighted)
  const avgPPU = totalVolume > 0 ? totalAmount / totalVolume : 0;
  
  const stateTax = calculateStateTax(transaction);
  const federalTax = calculateFederalTax(transaction);

  return {
    unit,
    locationName: transaction.locationName,
    city: transaction.locationCity,
    state: transaction.locationState,
    invoice: transaction.invoice,
    postDate: new Date(transaction.POSDate).toISOString().split('T')[0],
    tranDate: new Date(transaction.transactionDate).toISOString().split('T')[0],
    ppu: avgPPU,
    volume: totalVolume,
    amount: totalAmount,
    stateTax,
    federalTax,
  };
}

/**
 * Apply fuel tax filters to transactions
 */
export function applyFuelTaxFilters(
  transactions: Transaction[],
  filters: FuelTaxFilterOptions
): Transaction[] {
  let filtered = [...transactions];

  // Filter by country
  if (filters.country) {
    const countryCode = filters.country === 'Canada' ? 67 : 1;
    filtered = filtered.filter((t) => t.locationCountry === countryCode);
  }

  // Filter by currency
  if (filters.currency) {
    filtered = filtered.filter((t) => t.billingCurrency === filters.currency);
  }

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

  // Filter by state
  if (filters.state && filters.state !== 'ALL') {
    // Map full state names to abbreviations
    const stateAbbreviations: Record<string, string> = {
      'Alberta': 'AB',
      'British Columbia': 'BC',
      'Manitoba': 'MB',
      'New Brunswick': 'NB',
      'Newfoundland': 'NL',
      'Northwest Territories': 'NT',
      'Nova Scotia': 'NS',
      'Nunavut': 'NU',
      'Ontario': 'ON',
      'Prince Edward Island': 'PE',
      'Quebec': 'QC',
      'Saskatchewan': 'SK',
      'Yukon': 'YT',
      'Alabama': 'AL',
      'Alaska': 'AK',
      'Arizona': 'AZ',
      'Arkansas': 'AR',
      'California': 'CA',
      'Colorado': 'CO',
      'Connecticut': 'CT',
      'Delaware': 'DE',
      'Florida': 'FL',
      'Georgia': 'GA',
      'Hawaii': 'HI',
      'Idaho': 'ID',
      'Illinois': 'IL',
      'Indiana': 'IN',
      'Iowa': 'IA',
      'Kansas': 'KS',
      'Kentucky': 'KY',
      'Louisiana': 'LA',
      'Maine': 'ME',
      'Maryland': 'MD',
      'Massachusetts': 'MA',
      'Michigan': 'MI',
      'Minnesota': 'MN',
      'Mississippi': 'MS',
      'Missouri': 'MO',
      'Montana': 'MT',
      'Nebraska': 'NE',
      'Nevada': 'NV',
      'New Hampshire': 'NH',
      'New Jersey': 'NJ',
      'New Mexico': 'NM',
      'New York': 'NY',
      'North Carolina': 'NC',
      'North Dakota': 'ND',
      'Ohio': 'OH',
      'Oklahoma': 'OK',
      'Oregon': 'OR',
      'Pennsylvania': 'PA',
      'Rhode Island': 'RI',
      'South Carolina': 'SC',
      'South Dakota': 'SD',
      'Tennessee': 'TN',
      'Texas': 'TX',
      'Utah': 'UT',
      'Vermont': 'VT',
      'Virginia': 'VA',
      'Washington': 'WA',
      'West Virginia': 'WV',
      'Wisconsin': 'WI',
      'Wyoming': 'WY',
      'District of Columbia': 'DC',
    };

    const stateAbbr = stateAbbreviations[filters.state] || filters.state;
    filtered = filtered.filter((t) => t.locationState === stateAbbr);
  }

  return filtered;
}

/**
 * Group transactions by state and calculate totals
 */
export function generateFuelTaxReport(
  transactions: Transaction[],
  filters: FuelTaxFilterOptions,
  startDate: string,
  endDate: string
): FuelTaxReportData {
  // Apply filters
  const filteredTransactions = applyFuelTaxFilters(transactions, filters);

  logger.info('Generating fuel tax report', {
    totalTransactions: transactions.length,
    filteredTransactions: filteredTransactions.length,
    filters,
  });

  // Transform to fuel tax rows
  const rows = filteredTransactions.map(transformToFuelTaxRow);

  // Group by state
  const byStateMap = new Map<string, FuelTaxReportRow[]>();

  rows.forEach((row) => {
    if (!byStateMap.has(row.state)) {
      byStateMap.set(row.state, []);
    }
    byStateMap.get(row.state)!.push(row);
  });

  // Calculate state totals
  const byState: FuelTaxReportByState[] = Array.from(byStateMap.entries()).map(
    ([state, stateRows]) => {
      const totals = stateRows.reduce(
        (acc, row) => ({
          volume: acc.volume + row.volume,
          amount: acc.amount + row.amount,
          stateTax: acc.stateTax + row.stateTax,
          federalTax: acc.federalTax + row.federalTax,
        }),
        { volume: 0, amount: 0, stateTax: 0, federalTax: 0 }
      );

      return {
        state,
        transactions: stateRows,
        totals,
      };
    }
  );

  // Sort by state name
  byState.sort((a, b) => a.state.localeCompare(b.state));

  // Calculate grand totals
  const grandTotals = byState.reduce(
    (acc, stateData) => ({
      volume: acc.volume + stateData.totals.volume,
      amount: acc.amount + stateData.totals.amount,
      stateTax: acc.stateTax + stateData.totals.stateTax,
      federalTax: acc.federalTax + stateData.totals.federalTax,
    }),
    { volume: 0, amount: 0, stateTax: 0, federalTax: 0 }
  );

  // Get carrier name and other metadata
  const firstTransaction = filteredTransactions[0];
  const carrierName = firstTransaction?.carrierId
    ? `CARRIER ${firstTransaction.carrierId}`
    : 'UNKNOWN CARRIER';
  const carrierId = firstTransaction?.carrierId || '';
  const contractId = firstTransaction?.contractId.toString() || '';
  
  // Determine currency unit label
  const currencyLabel = filters.currency === 'USD' ? 'USD/Gallons' : 'CAD/Liters';

  return {
    carrierName,
    startDate,
    endDate,
    fuelType: filters.productType || 'All Fuel Products',
    carrierId,
    contractId,
    currency: currencyLabel,
    state: filters.state || 'ALL',
    totalRecords: rows.length,
    byState,
    grandTotals,
  };
}