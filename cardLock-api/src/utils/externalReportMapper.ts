// src/utils/externalReportMapper.ts

import { Transaction } from '../services/soapService/reports/getMCTransExtLocV2/getMCTransExtLocV2.soap.interface.js';
import { logger } from '../config/logger.js';

export interface ExternalReportRow {
  'SITE NUMBER': string;
  'NAME': string;
  'LOCATION': string;
  'PROV.': string;
  'PRODUCT': string;
  'NET PRICE': number;
  'FET': number;
  'PFT': number;
  'PCT': number;
  'LOCAL': number;
  'PRICE/LTR.': number;
  'GST/HST/FNT': number;
  'PST/QST': number;
  'TOTAL PRICE': number;
  'PRICE CHANGE': string;
}

export interface ExternalReportData {
  rows: ExternalReportRow[];
  metadata: {
    generatedDate: string;
    effectiveDate: string;
    customerNumber: string;
    companyName: string;
    totalRecords: number;
  };
}

/**
 * Get latest transaction per location/product combination
 */
function getLatestTransactionsByLocationProduct(
  transactions: Transaction[]
): Map<string, Transaction> {
  const latestMap = new Map<string, Transaction>();

  transactions.forEach((transaction) => {
    transaction.lineItems.forEach((lineItem) => {
      // Create unique key for location + product
      const key = `${transaction.locationId}-${lineItem.category}`;

      const existing = latestMap.get(key);
      if (!existing) {
        latestMap.set(key, transaction);
      } else {
        // Compare transaction dates, keep the latest
        const existingDate = new Date(existing.transactionDate);
        const currentDate = new Date(transaction.transactionDate);
        if (currentDate > existingDate) {
          latestMap.set(key, transaction);
        }
      }
    });
  });

  return latestMap;
}

/**
 * Extract tax amount by tax code
 */
function getTaxAmount(taxes: any[], taxCode: string): number {
  const tax = taxes.find((t) => t.taxCode?.toUpperCase() === taxCode.toUpperCase());
  return tax ? tax.amount : 0;
}

/**
 * Calculate net price (price before taxes)
 */
function calculateNetPrice(ppu: number, taxes: any[]): number {
  // Net price is PPU minus all taxes per unit
  const totalTaxPerUnit = taxes.reduce((sum, tax) => sum + tax.amount, 0);
  return Math.max(0, ppu - totalTaxPerUnit);
}

/**
 * Transform transactions into External Report rows
 */
export function generateExternalReport(
  transactions: Transaction[],
  startDate: string,
  endDate: string
): ExternalReportData {
  logger.info('Generating External Report (Pricing)', {
    totalTransactions: transactions.length,
    dateRange: { startDate, endDate },
  });

  const rows: ExternalReportRow[] = [];

  // Get latest transactions per location/product
  const latestMap = getLatestTransactionsByLocationProduct(transactions);

  logger.info(`Found ${latestMap.size} unique location/product combinations`);

  // Transform each unique combination into a row
  latestMap.forEach((transaction) => {
    transaction.lineItems.forEach((lineItem) => {
      const key = `${transaction.locationId}-${lineItem.category}`;
      
      // Only process if this is the transaction for this key
      if (latestMap.get(key) === transaction) {
        const lineTaxes = lineItem.lineTaxes || [];

        // Extract individual taxes
        const fet = getTaxAmount(lineTaxes, 'FET');
        const pft = getTaxAmount(lineTaxes, 'PFT');
        const pct = getTaxAmount(lineTaxes, 'PCT');
        const vtt = getTaxAmount(lineTaxes, 'VTT'); // Victoria Transit Tax
        const cap = getTaxAmount(lineTaxes, 'CAP'); // Carbon Tax
        
        // GST/HST/FNT (Federal taxes)
        const gst = getTaxAmount(lineTaxes, 'GST');
        const hst = getTaxAmount(lineTaxes, 'HST');
        const fnt = getTaxAmount(lineTaxes, 'FNT');
        const gstHstFnt = gst + hst + fnt;

        // PST/QST (Provincial taxes)
        const pst = getTaxAmount(lineTaxes, 'PST');
        const qst = getTaxAmount(lineTaxes, 'QST');
        const pstQst = pst + qst;

        // Calculate net price (before all taxes)
        const netPrice = calculateNetPrice(lineItem.ppu, lineTaxes);

        // Price per liter (PPU)
        const pricePerLiter = lineItem.ppu;

        // Total price (retail price)
        const totalPrice = lineItem.retailPPU || pricePerLiter;

        // LOCAL tax (VTT + CAP + other local taxes)
        const local = vtt + cap;

        const row: ExternalReportRow = {
          'SITE NUMBER': transaction.locationId,
          'NAME': transaction.locationName,
          'LOCATION': transaction.locationCity,
          'PROV.': transaction.locationState,
          'PRODUCT': lineItem.category || lineItem.groupCategory,
          'NET PRICE': netPrice,
          'FET': fet,
          'PFT': pft,
          'PCT': pct,
          'LOCAL': local,
          'PRICE/LTR.': pricePerLiter,
          'GST/HST/FNT': gstHstFnt,
          'PST/QST': pstQst,
          'TOTAL PRICE': totalPrice,
          'PRICE CHANGE': '', // Not available in transaction data
        };

        rows.push(row);
      }
    });
  });

  // Sort by location name, then product
  rows.sort((a, b) => {
    const nameCompare = a.NAME.localeCompare(b.NAME);
    if (nameCompare !== 0) return nameCompare;
    return a.PRODUCT.localeCompare(b.PRODUCT);
  });

  logger.info('External Report generated', {
    totalRows: rows.length,
  });

  return {
    rows,
    metadata: {
      generatedDate: new Date().toISOString().split('T')[0],
      effectiveDate: endDate.split('T')[0],
      customerNumber: '998544', // Static for now
      companyName: 'HUSKY OIL MARKETING COMPANY',
      totalRecords: rows.length,
    },
  };
}

/**
 * Get column names for External Report
 */
export function getExternalReportColumns(): string[] {
  return [
    'SITE NUMBER',
    'NAME',
    'LOCATION',
    'PROV.',
    'PRODUCT',
    'NET PRICE',
    'FET',
    'PFT',
    'PCT',
    'LOCAL',
    'PRICE/LTR.',
    'GST/HST/FNT',
    'PST/QST',
    'TOTAL PRICE',
    'PRICE CHANGE',
  ];
}