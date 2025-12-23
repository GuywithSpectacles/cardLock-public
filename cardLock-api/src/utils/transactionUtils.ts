// src/utils/transactionUtils.ts

import { Transaction } from '../services/soapService/reports/getMCTransExtLocV2/getMCTransExtLocV2.soap.interface.js';

export type CurrencyType = 'CAD' | 'USD' | 'MXN' | 'MULTI';

export interface TransactionFilterOptions {
  showFullCardNumber?: boolean;
  showOnlyNegative?: boolean;
  currency?: CurrencyType;
  
  // Match By Optional Information
  policy?: string;
  cardNumber?: string;
  cardholder?: string;
  driverId?: string;
  unit?: string; // Can be comma-separated
  subFleet?: string;
  odometerMin?: number;
  odometerMax?: number;
  otherInfos?: string; // Comma-separated
  purchaseItems?: string;
  locationId?: string;
  chain?: string;
  city?: string;
  cityExactMatch?: boolean;
  stateProvince?: string;
  country?: string;
  contract?: string;
  invoice?: string;
  invoiceExactMatch?: boolean;
  arNumber?: string;
  funding?: string;
}

export interface ExcelFormatTransaction {
  driverName: string;
  unit: string;
  transactionId: string;
  transactionTime: string;
  cardNumber: string;
  transactionDate: string;
  locationName: string;
  locationCity: string;
  locationState: string;
  productCode: string;
  pricePerUnit: number;
  quantity: number;
  pstAmount: number;
  totalExGst: number;
  gstAmount: number;
  hstAmount: number;
  qstAmount: number;
  amount: number;
}

/**
 * Mask card number - show first 6 and last 4 digits
 */
export function maskCardNumber(cardNumber: string): string {
  if (!cardNumber || cardNumber.length <= 10) {
    return cardNumber;
  }
  
  const first6 = cardNumber.substring(0, 6);
  const last4 = cardNumber.substring(cardNumber.length - 4);
  const masked = '*'.repeat(cardNumber.length - 10);
  
  return `${first6}${masked}${last4}`;
}

/**
 * Filter transactions by currency
 */
export function filterByCurrency(
  transactions: Transaction[],
  currency: CurrencyType
): Transaction[] {
  if (currency === 'MULTI') {
    return transactions;
  }
  
  return transactions.filter((t) => t.billingCurrency === currency);
}

/**
 * Filter only negative amounts (credits)
 */
export function filterNegativeAmounts(
  transactions: Transaction[]
): Transaction[] {
  return transactions.filter((t) => t.fundedTotal < 0);
}

/**
 * Extract driver name from transaction infos
 */
function getDriverName(transaction: Transaction): string {
  // Look for DRID (Driver ID) or DLIC (Driver License)
  const driverInfo = transaction.infos.find(
    (info) => info.type === 'DRID' || info.type === 'DLIC'
  );
  return driverInfo?.value || '';
}

/**
 * Extract unit from transaction infos
 */
function getUnit(transaction: Transaction): string {
  const unitInfo = transaction.infos.find((info) => info.type === 'UNIT');
  return unitInfo?.value || '';
}

/**
 * Calculate tax amounts by type
 */
function calculateTaxAmounts(transaction: Transaction) {
  let pstAmount = 0;
  let gstAmount = 0;
  let hstAmount = 0;
  let qstAmount = 0;

  // Calculate from line items
  transaction.lineItems.forEach((item) => {
    item.lineTaxes.forEach((tax) => {
      const taxCode = tax.taxCode.toUpperCase();
      
      if (taxCode === 'PST') {
        pstAmount += tax.amount;
      } else if (taxCode === 'GST') {
        // Only count net GST (grossNetFlag = 'N')
        if (tax.grossNetFlag === 'N') {
          gstAmount += tax.amount;
        }
      } else if (taxCode === 'HST') {
        hstAmount += tax.amount;
      } else if (taxCode === 'QST') {
        qstAmount += tax.amount;
      }
    });
  });

  // Also check transaction-level taxes
  transaction.transTaxes.forEach((tax) => {
    const taxCode = tax.taxCode.toUpperCase();
    
    if (taxCode === 'PST') {
      pstAmount += tax.amount;
    } else if (taxCode === 'GST') {
      if (tax.grossNetFlag === 'N') {
        gstAmount += tax.amount;
      }
    } else if (taxCode === 'HST') {
      hstAmount += tax.amount;
    } else if (taxCode === 'QST') {
      qstAmount += tax.amount;
    }
  });

  return { pstAmount, gstAmount, hstAmount, qstAmount };
}

/**
 * Calculate total excluding GST
 */
function calculateTotalExGst(transaction: Transaction, gstAmount: number): number {
  // Total EX GST = fundedTotal - gstAmount
  return transaction.fundedTotal - gstAmount;
}

/**
 * Transform transaction to Excel format
 */
export function transformToExcelFormat(
  transaction: Transaction,
  showFullCardNumber: boolean = false
): ExcelFormatTransaction[] {
  const driverName = getDriverName(transaction);
  const unit = getUnit(transaction);
  const cardNumber = showFullCardNumber
    ? transaction.cardNumber
    : maskCardNumber(transaction.cardNumber);

  // Format dates
  const transactionDate = new Date(transaction.transactionDate).toLocaleDateString();
  const transactionTime = new Date(transaction.transactionDate).toLocaleTimeString();

  // Calculate taxes
  const { pstAmount, gstAmount, hstAmount, qstAmount } = calculateTaxAmounts(transaction);
  const totalExGst = calculateTotalExGst(transaction, gstAmount);

  // Create one row per line item (similar to Excel export behavior)
  return transaction.lineItems.map((lineItem) => ({
    driverName,
    unit,
    transactionId: transaction.transactionId,
    transactionTime,
    cardNumber,
    transactionDate,
    locationName: transaction.locationName,
    locationCity: transaction.locationCity,
    locationState: transaction.locationState,
    productCode: lineItem.prodCD,
    pricePerUnit: lineItem.ppu,
    quantity: lineItem.quantity,
    pstAmount: pstAmount,
    totalExGst: totalExGst,
    gstAmount: gstAmount,
    hstAmount: hstAmount,
    qstAmount: qstAmount,
    amount: transaction.fundedTotal,
  }));
}

/**
 * Apply all filters to transactions
 */
export function applyFilters(
  transactions: Transaction[],
  options: TransactionFilterOptions
): Transaction[] {
  let filtered = [...transactions];

  // Apply currency filter
  if (options.currency && options.currency !== 'MULTI') {
    filtered = filterByCurrency(filtered, options.currency);
  }

  // Apply negative amounts filter
  if (options.showOnlyNegative) {
    filtered = filterNegativeAmounts(filtered);
  }

  // Apply Match By Optional Information filters
  if (options.policy) {
    filtered = filterByPolicy(filtered, options.policy);
  }

  if (options.cardNumber) {
    filtered = filterByCardNumber(filtered, options.cardNumber);
  }

  if (options.cardholder) {
    filtered = filterByCardholder(filtered, options.cardholder);
  }

  if (options.driverId) {
    filtered = filterByDriverId(filtered, options.driverId);
  }

  if (options.unit) {
    filtered = filterByUnit(filtered, options.unit);
  }

  if (options.subFleet) {
    filtered = filterBySubFleet(filtered, options.subFleet);
  }

  if (options.odometerMin !== undefined || options.odometerMax !== undefined) {
    filtered = filterByOdometerRange(filtered, options.odometerMin, options.odometerMax);
  }

  if (options.otherInfos) {
    filtered = filterByOtherInfos(filtered, options.otherInfos);
  }

  if (options.purchaseItems) {
    filtered = filterByPurchaseItems(filtered, options.purchaseItems);
  }

  if (options.locationId) {
    filtered = filterByLocationId(filtered, options.locationId);
  }

  if (options.chain) {
    filtered = filterByChain(filtered, options.chain);
  }

  if (options.city) {
    filtered = filterByCity(filtered, options.city, options.cityExactMatch || false);
  }

  if (options.stateProvince) {
    filtered = filterByStateProvince(filtered, options.stateProvince);
  }

  if (options.country) {
    filtered = filterByCountry(filtered, options.country);
  }

  if (options.contract) {
    filtered = filterByContract(filtered, options.contract);
  }

  if (options.invoice) {
    filtered = filterByInvoice(filtered, options.invoice, options.invoiceExactMatch || false);
  }

  if (options.arNumber) {
    filtered = filterByArNumber(filtered, options.arNumber);
  }

  if (options.funding) {
    filtered = filterByFunding(filtered, options.funding);
  }

  return filtered;
}

/**
 * Filter by policy
 */
function filterByPolicy(transactions: Transaction[], policy: string): Transaction[] {
  // Policy might be stored in metaData or infos
  return transactions.filter((t) => {
    const policyMeta = t.metaData.find((m) => m.typeId === 'CPOL');
    return policyMeta?.metaData === policy;
  });
}

/**
 * Filter by card number (partial match)
 */
function filterByCardNumber(transactions: Transaction[], cardNumber: string): Transaction[] {
  return transactions.filter((t) => t.cardNumber.includes(cardNumber));
}

/**
 * Filter by cardholder
 */
function filterByCardholder(transactions: Transaction[], cardholder: string): Transaction[] {
  // Cardholder might need to be fetched from another source or stored in transaction
  // For now, return all (placeholder)
  return transactions;
}

/**
 * Filter by driver ID (can be comma-separated for multiple)
 */
function filterByDriverId(transactions: Transaction[], driverId: string): Transaction[] {
  const driverIds = driverId.split(',').map((id) => id.trim());
  
  return transactions.filter((t) => {
    const driverInfo = t.infos.find((info) => info.type === 'DRID' || info.type === 'DLIC');
    return driverInfo && driverIds.includes(driverInfo.value);
  });
}

/**
 * Filter by unit (can be comma-separated for multiple)
 */
function filterByUnit(transactions: Transaction[], unit: string): Transaction[] {
  const units = unit.split(',').map((u) => u.trim());
  
  return transactions.filter((t) => {
    const unitInfo = t.infos.find((info) => info.type === 'UNIT');
    return unitInfo && units.includes(unitInfo.value);
  });
}

/**
 * Filter by sub fleet
 */
function filterBySubFleet(transactions: Transaction[], subFleet: string): Transaction[] {
  // Sub fleet might be in metaData or a specific field
  // Placeholder implementation
  return transactions;
}

/**
 * Filter by odometer range
 */
function filterByOdometerRange(
  transactions: Transaction[],
  min?: number,
  max?: number
): Transaction[] {
  return transactions.filter((t) => {
    const odometerInfo = t.infos.find((info) => info.type === 'ODRD');
    if (!odometerInfo) return false;
    
    const odometer = parseFloat(odometerInfo.value);
    if (isNaN(odometer)) return false;
    
    if (min !== undefined && odometer < min) return false;
    if (max !== undefined && odometer > max) return false;
    
    return true;
  });
}

/**
 * Filter by other infos (comma-separated checkboxes)
 * Filters transactions that HAVE these info types
 */
function filterByOtherInfos(transactions: Transaction[], otherInfos: string): Transaction[] {
  const infoTypes = otherInfos.split(',').map((type) => type.trim());
  
  // Map frontend names to actual info type codes
  const infoTypeMap: Record<string, string> = {
    'BILLING_ID': 'BILLING',
    'CARRIER_ID': 'CARRIER',
    'CONTROL_NUMBER': 'CONTROL',
    'DRIVER_LICENSE': 'DLIC',
    'DRIVER_LICENSE_STATE': 'DLICSTATE',
    'Fuel_Tank_Capacity': 'FUELCAP',
    'HUBOMETER': 'HUBOMETER',
    'LICENSE_NUMBER': 'LICENSE',
    'PURCHASE_ORDER': 'PONB',
    'Required_Fuel_Type': 'FUELTYPE',
    'TRAILER_NUMBER': 'TRLR',
    'TRIP_NUMBER': 'TRIP',
  };
  
  return transactions.filter((t) => {
    // Check if transaction has ALL the required info types
    return infoTypes.every((reqType) => {
      const mappedType = infoTypeMap[reqType] || reqType;
      return t.infos.some((info) => info.type === mappedType);
    });
  });
}

/**
 * Filter by purchase items (product category)
 */
function filterByPurchaseItems(transactions: Transaction[], purchaseItems: string): Transaction[] {
  if (purchaseItems === 'All Diesel Products') {
    return transactions.filter((t) => 
      t.lineItems.some((item) => 
        item.category.includes('ULSD') || 
        item.category.includes('DIESEL') ||
        item.category.includes('DSL')
      )
    );
  }
  
  return transactions.filter((t) => 
    t.lineItems.some((item) => item.category === purchaseItems)
  );
}

/**
 * Filter by location ID
 */
function filterByLocationId(transactions: Transaction[], locationId: string): Transaction[] {
  return transactions.filter((t) => t.locationId === locationId);
}

/**
 * Filter by chain ID
 */
function filterByChain(transactions: Transaction[], chain: string): Transaction[] {
  return transactions.filter((t) => t.locationChainId.toString() === chain);
}

/**
 * Filter by city (exact or partial match)
 */
function filterByCity(
  transactions: Transaction[],
  city: string,
  exactMatch: boolean
): Transaction[] {
  if (exactMatch) {
    return transactions.filter((t) => 
      t.locationCity.toLowerCase() === city.toLowerCase()
    );
  }
  
  return transactions.filter((t) => 
    t.locationCity.toLowerCase().includes(city.toLowerCase())
  );
}

/**
 * Filter by state/province
 */
function filterByStateProvince(transactions: Transaction[], stateProvince: string): Transaction[] {
  return transactions.filter((t) => t.locationState === stateProvince);
}

/**
 * Filter by country
 */
function filterByCountry(transactions: Transaction[], country: string): Transaction[] {
  // Country codes: 67 = Canada, 1 = USA
  const countryMap: Record<string, number> = {
    'Canada': 67,
    'United States': 1,
    'Mexico': 52,
  };
  
  const countryCode = countryMap[country];
  if (!countryCode) return transactions;
  
  return transactions.filter((t) => t.country === countryCode);
}

/**
 * Filter by contract
 */
function filterByContract(transactions: Transaction[], contract: string): Transaction[] {
  // Extract contract ID from "8655 - SIGNATURE FUEL DISTRIBUTORS" format
  const contractId = contract.split(' ')[0];
  return transactions.filter((t) => t.contractId.toString() === contractId);
}

/**
 * Filter by invoice (exact or partial match)
 */
function filterByInvoice(
  transactions: Transaction[],
  invoice: string,
  exactMatch: boolean
): Transaction[] {
  if (exactMatch) {
    return transactions.filter((t) => t.invoice === invoice);
  }
  
  return transactions.filter((t) => t.invoice.includes(invoice));
}

/**
 * Filter by AR Number
 */
function filterByArNumber(transactions: Transaction[], arNumber: string): Transaction[] {
  // Extract AR number from "C1732229360 - SIGNATURE FUEL DISTRIBUTORS" format
  const arNum = arNumber.split(' ')[0];
  return transactions.filter((t) => t.arNumber === arNum);
}

/**
 * Filter by funding type
 */
function filterByFunding(transactions: Transaction[], funding: string): Transaction[] {
  // Funding type might be in metaData or transaction type
  // Placeholder implementation
  return transactions;
}

/**
 * Transform transactions to Excel format with filters applied
 */
export function transformTransactionsToExcel(
  transactions: Transaction[],
  options: TransactionFilterOptions = {}
): ExcelFormatTransaction[] {
  // Apply filters first
  const filtered = applyFilters(transactions, options);

  // Transform to Excel format
  const excelData: ExcelFormatTransaction[] = [];
  
  filtered.forEach((transaction) => {
    const rows = transformToExcelFormat(
      transaction,
      options.showFullCardNumber || false
    );
    excelData.push(...rows);
  });

  return excelData;
}

/**
 * Get currency unit label
 */
export function getCurrencyUnit(currency: string): string {
  const units: Record<string, string> = {
    CAD: 'Liters',
    USD: 'Gallons',
    MXN: 'Liters',
  };
  
  return units[currency] || 'Units';
}