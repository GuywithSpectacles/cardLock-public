// src/utils/stateProvinceVolumeMapper.ts

import { Transaction } from '../services/soapService/reports/getMCTransExtLocV2/getMCTransExtLocV2.soap.interface.js';
import { logger } from '../config/logger.js';

export interface StateProvinceVolumeSummary {
  stateProvince: string;
  volume: number;
  amount: number;
  currency: string;
  unitMeasure: string; // Liters or Gallons
}

export interface StateProvinceVolumeReportData {
  carrier: string;
  contractId: number;
  carrierId: string;
  startDate: string;
  endDate: string;
  fuelType: string;
  totalRecords: number;
  byStateProvince: StateProvinceVolumeSummary[];
  totals: {
    volume: number;
    amount: number;
  };
  generatedAt: string;
}

export interface StateProvinceVolumeFilterOptions {
  currency?: 'CAD/Liters' | 'USD/Gallons';
  productType?: string;
  contract?: string;
}

// Fuel type category mappings
const DIESEL_CATEGORIES = ['ULSD', 'DSL', 'DIESEL', 'BDSL', 'BIODIESEL', 'DSLM', 'MDSL', 'TAXEXDIE', 'MARKEDRF', 'MRFR'];
const GASOLINE_CATEGORIES = ['GAS', 'GASOLINE', 'GASM', 'GASP', 'MGAS', 'TAXEXGAS', 'AVGS'];
const ALL_FUEL_CATEGORIES = [
  'ULSD', 'DSL', 'BDSL', 'DSLM', 'MDSL', 'GAS', 'GASM', 'GASP', 'MGAS',
  'APRO', 'AVGS', 'BPRP', 'DEF', 'FURN', 'JET', 'KERO', 'NGAS', 'PROP', 'RFR', 'RFRM'
];

// Product type to fuel category mapping
const PRODUCT_TYPE_MAP: Record<string, string> = {
  'APRO - AUTO PROPANE': 'APRO',
  'AVGS - AVIATION GAS': 'AVGS',
  'BDSL - BIO DIESEL - NEW': 'BDSL',
  'BPRP - MISC PROPANE': 'BPRP',
  'DEF - DIESEL EXHAUST FLUID UREA': 'DEF',
  'DSL - DIESEL': 'DSL',
  'DSLM - MEXICO DIESEL': 'DSLM',
  'FURN - FURNACE OIL': 'FURN',
  'GAS - GASOLINE': 'GAS',
  'GASM - MEXICO GAS MAGNA': 'GASM',
  'GASP - Premium Gas Mexico': 'GASP',
  'JET - JET FUEL': 'JET',
  'KERO - KEROSENE': 'KERO',
  'MDSL - MARKED DIESEL': 'MDSL',
  'MGAS - TAX EXEMPT GAS': 'MGAS',
  'MRFR - MARKED RFR': 'MRFR',
  'NGAS - NATURAL GAS': 'NGAS',
  'PROP - PROPANE': 'PROP',
  'RFR - REEFER': 'RFR',
  'RFRM - THERMO': 'RFRM',
  'ULSD - ULTRA LOW SULFUR DIESEL': 'ULSD',
};

/**
 * Determine if a line item matches the fuel type filter
 */
function matchesFuelType(category: string, fuelTypeFilter: string): boolean {
  const upperCategory = category.toUpperCase();
  
  switch (fuelTypeFilter) {
    case 'All Diesel Products':
      return DIESEL_CATEGORIES.some(cat => upperCategory.includes(cat));
    case 'All Fuel Products':
      return ALL_FUEL_CATEGORIES.some(cat => upperCategory.includes(cat));
    default:
      // Check if it's a specific product type from the dropdown
      const mappedCategory = PRODUCT_TYPE_MAP[fuelTypeFilter];
      if (mappedCategory) {
        return upperCategory.includes(mappedCategory);
      }
      // Fallback to exact match
      return upperCategory === fuelTypeFilter.toUpperCase();
  }
}

/**
 * Get unit measure based on currency selection
 */
function getUnitMeasure(currencyUnit: string): string {
  return currencyUnit === 'CAD/Liters' ? 'Liters' : 'Gallons';
}

/**
 * Get currency from currency/unit selection
 */
function getCurrency(currencyUnit: string): string {
  return currencyUnit === 'CAD/Liters' ? 'CAD' : 'USD';
}

/**
 * Apply filters to transactions
 */
export function applyStateProvinceFilters(
  transactions: Transaction[],
  filters: StateProvinceVolumeFilterOptions
): Transaction[] {
  let filtered = [...transactions];

  // Currency filter (filter by currency from currency/unit selection)
  if (filters.currency) {
    const currency = getCurrency(filters.currency);
    filtered = filtered.filter((t) => t.billingCurrency === currency);
  }

  // Contract filter
  if (filters.contract && filters.contract !== 'All Contracts') {
    const contractId = parseInt(filters.contract.split(' - ')[0]);
    filtered = filtered.filter((t) => t.contractId === contractId);
  }

  return filtered;
}

/**
 * Generate State/Province Volume Summary Report
 */
export function generateStateProvinceVolumeReport(
  transactions: Transaction[],
  filters: StateProvinceVolumeFilterOptions,
  startDate: string,
  endDate: string,
  carrierNameMap: Map<string, string>
): StateProvinceVolumeReportData {
  logger.info('Generating State/Province Volume Summary report', {
    totalTransactions: transactions.length,
    filters,
  });

  // Apply filters
  const filteredTransactions = applyStateProvinceFilters(transactions, filters);

  // Group by state/province and aggregate
  const stateProvinceMap = new Map<string, {
    volume: number;
    amount: number;
    currency: string;
    unitMeasure: string;
    transactionCount: number;
  }>();

  let totalVolume = 0;
  let totalAmount = 0;
  let totalRecords = 0;

  const currency = getCurrency(filters.currency || 'CAD/Liters');
  const unitMeasure = getUnitMeasure(filters.currency || 'CAD/Liters');

  filteredTransactions.forEach((transaction) => {
    const state = transaction.locationState || 'UNKNOWN';
    const productTypeFilter = filters.productType || 'All Diesel Products';

    // Process each line item
    transaction.lineItems.forEach((lineItem) => {
      // Check if line item matches product type filter
      if (!matchesFuelType(lineItem.category, productTypeFilter)) {
        return;
      }

      const volume = lineItem.quantity;
      const amount = lineItem.amount;

      // Initialize state entry if doesn't exist
      if (!stateProvinceMap.has(state)) {
        stateProvinceMap.set(state, {
          volume: 0,
          amount: 0,
          currency,
          unitMeasure,
          transactionCount: 0,
        });
      }

      // Aggregate
      const stateData = stateProvinceMap.get(state)!;
      stateData.volume += volume;
      stateData.amount += amount;
      stateData.transactionCount++;

      totalVolume += volume;
      totalAmount += amount;
    });

    totalRecords++;
  });

  // Convert map to array and sort by state
  const byStateProvince: StateProvinceVolumeSummary[] = Array.from(
    stateProvinceMap.entries()
  )
    .map(([stateProvince, data]) => ({
      stateProvince,
      volume: data.volume,
      amount: data.amount,
      currency: data.currency,
      unitMeasure: data.unitMeasure,
    }))
    .sort((a, b) => a.stateProvince.localeCompare(b.stateProvince));

  // Get carrier info from first transaction
  let carrierName = 'All';
  let carrierId = 'All';
  let contractId = 0;

  if (filteredTransactions.length > 0) {
    const firstTrans = filteredTransactions[0];
    carrierId = firstTrans.carrierId;
    carrierName = carrierNameMap.get(carrierId) || carrierId;
    contractId = firstTrans.contractId;
    
    // Override with filter if specified
    if (filters.contract && filters.contract !== 'All Contracts') {
      contractId = parseInt(filters.contract.split(' - ')[0]);
    }
  }

  const reportData: StateProvinceVolumeReportData = {
    carrier: carrierName,
    contractId,
    carrierId,
    startDate,
    endDate,
    fuelType: filters.productType || 'All Diesel Products',
    totalRecords,
    byStateProvince,
    totals: {
      volume: totalVolume,
      amount: totalAmount,
    },
    generatedAt: new Date().toISOString(),
  };

  logger.info('State/Province Volume Summary report generated', {
    stateProvinceCount: byStateProvince.length,
    totalRecords,
    totalVolume,
    totalAmount,
  });

  return reportData;
}