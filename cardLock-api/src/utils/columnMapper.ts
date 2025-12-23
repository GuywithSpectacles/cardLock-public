// src/utils/columnMapper.ts

import { Transaction } from '../services/soapService/reports/getMCTransExtLocV2/getMCTransExtLocV2.soap.interface.js';

export type ColumnValue = string | number | boolean | null;

/**
 * Column extractor function type
 */
export type ColumnExtractor = (transaction: Transaction) => ColumnValue;

/**
 * Default columns (18 columns matching Excel export)
 */
export const DEFAULT_COLUMNS = [
  'Driver Name',
  'Unit',
  'Transaction ID',
  'Transaction Time',
  'Card Number',
  'Transaction Date',
  'Location Name',
  'Location City',
  'Location State/Province',
  'Product Code',
  'Price Per Unit',
  'Quantity',
  'PST Amount',
  'Total EX GST',
  'GST Amount',
  'HST Amount',
  'QST Amount',
  'Amount',
];

/**
 * Column extractor mapping
 * Maps column names to functions that extract data from transaction
 */
export const COLUMN_EXTRACTORS: Record<string, ColumnExtractor> = {
  // Default columns
  'Driver Name': (t) => {
    const driver = t.infos.find((i) => i.type === 'DRID' || i.type === 'DLIC');
    return driver?.value || '';
  },
  Unit: (t) => {
    const unit = t.infos.find((i) => i.type === 'UNIT');
    return unit?.value || '';
  },
  'Transaction ID': (t) => t.transactionId,
  'Transaction Time': (t) => new Date(t.transactionDate).toLocaleTimeString(),
  'Card Number': (t) => t.cardNumber,
  'Transaction Date': (t) => new Date(t.transactionDate).toLocaleDateString(),
  'Location Name': (t) => t.locationName,
  'Location City': (t) => t.locationCity,
  'Location State/Province': (t) => t.locationState,
  'Product Code': (t) => t.lineItems[0]?.prodCD || '',
  'Price Per Unit': (t) => t.lineItems[0]?.ppu || 0,
  Quantity: (t) => t.lineItems.reduce((sum, item) => sum + item.quantity, 0),
  'PST Amount': (t) => calculateTaxAmount(t, 'PST'),
  'Total EX GST': (t) => t.fundedTotal - calculateTaxAmount(t, 'GST'),
  'GST Amount': (t) => calculateTaxAmount(t, 'GST'),
  'HST Amount': (t) => calculateTaxAmount(t, 'HST'),
  'QST Amount': (t) => calculateTaxAmount(t, 'QST'),
  Amount: (t) => t.fundedTotal,

  // Transaction columns
  'AR Number_ENG': (t) => t.arNumber,
  'Authorization Code': (t) => t.authCode,
  'Billing Currency': (t) => t.billingCurrency,
  'Billing Invoice': (t) => t.invoice,
  'Contract ID': (t) => t.contractId,
  'Conversion Rate': (t) => t.conversionRate,
  'Cross Reference': (t) => t.transactionId,
  'Data Capture Fees': (t) => t.carrierFee,
  'Direct Bill / Funded': (t) => t.fundedTotal,
  'Discount Type': (t) => t.discType,
  'Hand Entered': (t) => t.handEntered,
  Invoice: (t) => t.invoice,
  'Message Delivered': (t) => t.messageDLVD,
  'Overridden By': (t) => '',
  Override: (t) => t.override,
  'Override Date': (t) => '',
  'Override Time': (t) => '',
  'Policy Description': (t) => {
    const policy = t.metaData.find((m) => m.typeId === 'CPOL');
    return policy?.description || '';
  },
  'Policy Number': (t) => {
    const policy = t.metaData.find((m) => m.typeId === 'CPOL');
    return policy?.metaData || '';
  },
  'POS Date': (t) => t.POSDate,
  'POS Time': (t) => new Date(t.POSDate).toLocaleTimeString(),
  'Total Amount': (t) => t.fundedTotal,
  'Total Due': (t) => t.fundedTotal,
  'Transaction Currency': (t) => t.billingCurrency,
  'Transaction Discount': (t) => t.discAmount,
  'Transaction Fee': (t) =>
    t.carrierFee + t.issuerFee + t.suprFee + t.nonAreaFee,
  'Transaction Gross': (t) => t.prefTotal,

  // Tax columns
  'CAP Amount': (t) => calculateTaxAmount(t, 'CAP'),
  'CAP Rate': (t) => calculateTaxRate(t, 'CAP'),
  'FED Amount': (t) => calculateTaxAmount(t, 'FED'),
  'FED Rate': (t) => calculateTaxRate(t, 'FED'),
  'FET Amount': (t) => calculateTaxAmount(t, 'FET'),
  'FET Rate': (t) => calculateTaxRate(t, 'FET'),
  'FFC Amount': (t) => calculateTaxAmount(t, 'FFC'),
  'FFC Rate': (t) => calculateTaxRate(t, 'FFC'),
  'FNT Amount': (t) => calculateTaxAmount(t, 'FNT'),
  'FNT Rate': (t) => calculateTaxRate(t, 'FNT'),
  'FNT Tax on Fee Amount': (t) => calculateTaxOnFee(t, 'FNT'),
  'FTR Amount': (t) => calculateTaxAmount(t, 'FTR'),
  'FTR Rate': (t) => calculateTaxRate(t, 'FTR'),
  'GST Rate': (t) => calculateTaxRate(t, 'GST'),
  'GST Tax on Fee Amount': (t) => calculateTaxOnFee(t, 'GST'),
  'HST Rate': (t) => calculateTaxRate(t, 'HST'),
  'HST Tax on Fee Amount': (t) => calculateTaxOnFee(t, 'HST'),
  'PCT Amount': (t) => calculateTaxAmount(t, 'PCT'),
  'PCT Rate': (t) => calculateTaxRate(t, 'PCT'),
  'PFT Amount': (t) => calculateTaxAmount(t, 'PFT'),
  'PFT Rate': (t) => calculateTaxRate(t, 'PFT'),
  'PST Rate': (t) => calculateTaxRate(t, 'PST'),
  'QST Rate': (t) => calculateTaxRate(t, 'QST'),
  'QST Tax on Fee Amount': (t) => calculateTaxOnFee(t, 'QST'),
  'SFTX Amount': (t) => calculateTaxAmount(t, 'SFTX'),
  'SFTX Rate': (t) => calculateTaxRate(t, 'SFTX'),
  'UTA Amount': (t) => calculateTaxAmount(t, 'UTA'),
  'UTA Rate': (t) => calculateTaxRate(t, 'UTA'),
  'VTT Amount': (t) => calculateTaxAmount(t, 'VTT'),
  'VTT Rate': (t) => calculateTaxRate(t, 'VTT'),

  // Location columns
  'Chain Description': (t) => getChainDescription(t.locationChainId),
  'Chain ID': (t) => t.locationChainId,
  'GST Tax ID': (t) => '',
  'Location Address': (t) => t.locationAddress,
  'Location Country': (t) => getCountryName(t.locationCountry),
  'Location ID': (t) => t.locationId,
  'Location Postal Code': (t) => t.locationZip,
  'QST Tax ID': (t) => '',

  // Prompts columns
  'Billing ID': (t) => getInfoValue(t, 'BILLING'),
  'Class Code': (t) => getInfoValue(t, 'CLASS'),
  'Control Number': (t) => getInfoValue(t, 'CONTROL'),
  'Customer Number': (t) => getInfoValue(t, 'CUST'),
  'Customer Vehicle Name': (t) => getInfoValue(t, 'VEHNAME'),
  'Customer Vehicle Number': (t) => getInfoValue(t, 'VEHNUM'),
  'District Code': (t) => getInfoValue(t, 'DISTRICT'),
  'Domicile Location': (t) => getInfoValue(t, 'DOMICILE'),
  'Driver ID': (t) => getInfoValue(t, 'DRID'),
  'Driver License Number': (t) => getInfoValue(t, 'DLIC'),
  'Driver Licence State': (t) => getInfoValue(t, 'DLICSTATE'),
  'First Initial': (t) => getInfoValue(t, 'FIRST'),
  Hubometer: (t) => getInfoValue(t, 'HUBOMETER'),
  'Last Name': (t) => getInfoValue(t, 'LAST'),
  'Lessee Number': (t) => getInfoValue(t, 'LESSEE'),
  'License Number': (t) => getInfoValue(t, 'LICENSE'),
  'License State': (t) => getInfoValue(t, 'LICSTATE'),
  'Location Code': (t) => getInfoValue(t, 'LOCCODE'),
  Odometer: (t) => getInfoValue(t, 'ODRD'),
  'Personal Id': (t) => getInfoValue(t, 'PPIN'),
  'Product Line': (t) => getInfoValue(t, 'PRODLINE'),
  'Product Line Desc': (t) => getInfoValue(t, 'PRODLINEDESC'),
  'Purchase Order Number': (t) => getInfoValue(t, 'PONB'),
  'Reefer Hours': (t) => getInfoValue(t, 'REEFERHRS'),
  'Reefer Temperature': (t) => getInfoValue(t, 'REEFERTEMP'),
  'Sub Fleet': (t) => getInfoValue(t, 'SUBFLEET'),
  'Subproduct Line Code': (t) => getInfoValue(t, 'SUBPRODLINE'),
  'Subproduct Line Desc': (t) => getInfoValue(t, 'SUBPRODLINEDESC'),
  'Trailer Number': (t) => getInfoValue(t, 'TRLR'),
  'Trip Number': (t) => getInfoValue(t, 'TRIP'),
  'Vehicle Type': (t) => getInfoValue(t, 'VEHTYPE'),
  VIN: (t) => getInfoValue(t, 'VIN'),

  // Generic product column generators will be added below
};

/**
 * Product category mappings
 * Maps user-friendly product names to actual category codes in transactions
 */
const PRODUCT_CATEGORIES: Record<string, string[]> = {
  'All Diesel': ['ULSD', 'DIESEL', 'DSL', 'D LS', 'DIESEL LS'],
  'All Fuel': [
    'ULSD',
    'DIESEL',
    'DSL',
    'GAS',
    'REGULAR',
    'PREMIUM',
    'MID',
    'ETHANOL',
  ],
  'All Reefer': ['REEFER', 'RFR'],
  'Bio Diesel': ['BIO', 'BIODIESEL', 'B20', 'B5'],
  'Bio Diesel Reefer': ['BIO REEFER', 'BIODIESEL REEFER'],
  'D Ls Dyed': ['D LS DYED', 'DIESEL DYED'],
  'D Ls Dyed Reefer': ['D LS DYED REEFER'],
  'Def Packaged': ['DEF PKG', 'DEF PACKAGED'],
  'Deff Ls Lt': ['DEFF LS LT'],
  'Deff Ls Lt Reefer': ['DEFF LS LT REEFER'],
  'Diesel Ls': ['DIESEL LS', 'DSL LS'],
  'Diesel Ls Reefer': ['DIESEL LS REEFER'],
  'Dsl Eff D': ['DSL EFF D'],
  'Dsl Eff D Reefer': ['DSL EFF D REEFER'],
  'Dsl Eff Ls': ['DSL EFF LS'],
  'Dsl Eff Ls Reefer': ['DSL EFF LS REEFER'],
  'Eth Mid': ['ETH MID', 'ETHANOL MID'],
  'Eth Mid Dye': ['ETH MID DYE'],
  'Eth Mid Dye Reefer': ['ETH MID DYE REEFER'],
  'Eth Mid Reefer': ['ETH MID REEFER'],
  'Eth Reg Dye': ['ETH REG DYE'],
  'Eth Reg Dye Reefer': ['ETH REG DYE REEFER'],
  'Ethanol Reg': ['ETHANOL REG', 'ETH REG'],
  'Ethanol Reg Reefer': ['ETHANOL REG REEFER'],
  'Marked Bio Diesel': ['MARKED BIO', 'MARKED BIODIESEL'],
  'Marked Bio Diesel Reefer': ['MARKED BIO REEFER'],
  Mid: ['MID', 'MIDGRADE'],
  'Mid Dyed': ['MID DYED'],
  'Mid Dyed Reefer': ['MID DYED REEFER'],
  'Mid Reefer': ['MID REEFER'],
  'Mogas P91 E Dca': ['MOGAS P91 E DCA'],
  'Mogas P91 E Dca Rfr': ['MOGAS P91 E DCA RFR'],
  'Mogas P91-e Dca Dyed': ['MOGAS P91-E DCA DYED'],
  'Mogas P91-e Dca Dyed Rfr': ['MOGAS P91-E DCA DYED RFR'],
  'Prem Dyed': ['PREM DYED', 'PREMIUM DYED'],
  'Prem Dyed Reefer': ['PREM DYED REEFER'],
  Premium: ['PREMIUM', 'PREM'],
  'Premium Reefer': ['PREMIUM REEFER', 'PREM REEFER'],
  'Reg Dyed': ['REG DYED', 'REGULAR DYED'],
  'Reg Dyed Reefer': ['REG DYED REEFER'],
  Regular: ['REGULAR', 'REG'],
  'Regular Reefer': ['REGULAR REEFER', 'REG REEFER'],
  'Unbranded Def': ['UNBRANDED DEF', 'DEF'],
  ULSD: ['ULSD'],
};

/**
 * Product column metrics
 */
const PRODUCT_METRICS = [
  'Amount',
  'Line Item Discount',
  'Line Item Gross',
  'Posted/Retail PPU',
  'Price Per Unit',
  'Quantity',
  'Total EX GST',
  'Total EX Taxes',
];

/**
 * Auto-generate product columns for all products and metrics
 */
function generateProductColumns(): Record<string, ColumnExtractor> {
  const columns: Record<string, ColumnExtractor> = {};

  Object.entries(PRODUCT_CATEGORIES).forEach(([productName, categories]) => {
    PRODUCT_METRICS.forEach((metric) => {
      const columnName = `${productName} - ${metric}`;

      columns[columnName] = (t: Transaction) => {
        switch (metric) {
          case 'Amount':
            return calculateProductAmount(t, categories);

          case 'Line Item Discount':
            return calculateProductDiscount(t, categories);

          case 'Line Item Gross':
            return calculateProductGross(t, categories);

          case 'Posted/Retail PPU':
            return calculateProductRetailPPU(t, categories);

          case 'Price Per Unit':
            return calculateProductPPU(t, categories);

          case 'Quantity':
            return calculateProductQuantity(t, categories);

          case 'Total EX GST':
            return (
              calculateProductAmount(t, categories) -
              calculateProductTax(t, categories, 'GST')
            );

          case 'Total EX Taxes':
            return calculateProductAmountExTaxes(t, categories);

          default:
            return 0;
        }
      };
    });
  });

  return columns;
}

// Generate all product columns
const GENERATED_PRODUCT_COLUMNS = generateProductColumns();

// Merge generated columns with manual columns
Object.assign(COLUMN_EXTRACTORS, GENERATED_PRODUCT_COLUMNS);

// Add standalone columns
COLUMN_EXTRACTORS['Disc Amt'] = (t) => t.discAmount;
COLUMN_EXTRACTORS['Disc Cost'] = (t) => t.discAmount;
COLUMN_EXTRACTORS['Line Item Discount'] = (t) => {
  return t.lineItems.reduce((sum, item) => sum + item.discAmount, 0);
};
COLUMN_EXTRACTORS['Line Item Gross'] = (t) => {
  return t.lineItems.reduce((sum, item) => sum + item.retailAmount, 0);
};
COLUMN_EXTRACTORS['Posted/Retail PPU'] = (t) => {
  const totalRetail = t.lineItems.reduce(
    (sum, item) => sum + item.retailAmount,
    0
  );
  const totalQty = t.lineItems.reduce((sum, item) => sum + item.quantity, 0);
  return totalQty > 0 ? totalRetail / totalQty : 0;
};
COLUMN_EXTRACTORS['Total EX Taxes'] = (t) => {
  return t.fundedTotal - calculateAllTaxes(t);
};
COLUMN_EXTRACTORS['Product Description'] = (t) => {
  return t.lineItems.map((item) => item.category).join(', ');
};
COLUMN_EXTRACTORS['Packaged - Amount'] = (t) => {
  return calculateProductAmount(t, ['PACKAGED', 'PKG']);
};
COLUMN_EXTRACTORS['Shower - Amount'] = (t) => {
  return calculateProductAmount(t, ['SHOWER']);
};
COLUMN_EXTRACTORS['All Non-Fuel - Amount'] = (t) => {
  // Non-fuel items (services, merchandise, etc.)
  const fuelCategories = [
    'ULSD',
    'DIESEL',
    'DSL',
    'GAS',
    'REGULAR',
    'PREMIUM',
    'MID',
    'ETHANOL',
  ];
  return t.lineItems
    .filter(
      (item) => !fuelCategories.some((cat) => item.category.includes(cat))
    )
    .reduce((sum, item) => sum + item.amount, 0);
};

/**
 * Calculate tax amount by tax code
 */
function calculateTaxAmount(transaction: Transaction, taxCode: string): number {
  let total = 0;

  // From line items
  transaction.lineItems.forEach((item) => {
    item.lineTaxes.forEach((tax) => {
      if (tax.taxCode.toUpperCase() === taxCode && tax.grossNetFlag === 'N') {
        total += tax.amount;
      }
    });
  });

  // From transaction taxes
  transaction.transTaxes.forEach((tax) => {
    if (tax.taxCode.toUpperCase() === taxCode && tax.grossNetFlag === 'N') {
      total += tax.amount;
    }
  });

  return total;
}

/**
 * Calculate tax rate
 */
function calculateTaxRate(transaction: Transaction, taxCode: string): number {
  const taxAmount = calculateTaxAmount(transaction, taxCode);
  if (taxAmount === 0 || transaction.fundedTotal === 0) return 0;
  return (taxAmount / transaction.fundedTotal) * 100;
}

/**
 * Calculate tax on fee
 */
function calculateTaxOnFee(transaction: Transaction, taxCode: string): number {
  return transaction.transTaxes
    .filter(
      (tax) =>
        tax.taxCode.toUpperCase() === `${taxCode}FEE` ||
        tax.taxDescription.includes('FEE')
    )
    .reduce((sum, tax) => sum + tax.amount, 0);
}

/**
 * Get info value by type
 */
function getInfoValue(transaction: Transaction, type: string): string {
  const info = transaction.infos.find((i) => i.type === type);
  return info?.value || '';
}

/**
 * Get chain description
 */
function getChainDescription(chainId: number): string {
  const chains: Record<number, string> = {
    0: 'Other',
    1: 'PILOT FLYING J',
    2: 'LOVES',
    3: 'TA/PETRO',
    10: 'IMPERIAL OIL',
    // Add more as needed
  };
  return chains[chainId] || '';
}

/**
 * Get country name
 */
function getCountryName(countryCode: number): string {
  const countries: Record<number, string> = {
    1: 'United States',
    67: 'Canada',
    52: 'Mexico',
  };
  return countries[countryCode] || '';
}

/**
 * Calculate product amount by categories
 */
function calculateProductAmount(
  transaction: Transaction,
  categories: string[]
): number {
  return transaction.lineItems
    .filter((item) => categories.some((cat) => item.category.includes(cat)))
    .reduce((sum, item) => sum + item.amount, 0);
}

/**
 * Calculate product quantity by categories
 */
function calculateProductQuantity(
  transaction: Transaction,
  categories: string[]
): number {
  return transaction.lineItems
    .filter((item) => categories.some((cat) => item.category.includes(cat)))
    .reduce((sum, item) => sum + item.quantity, 0);
}

/**
 * Calculate product PPU by categories
 */
function calculateProductPPU(
  transaction: Transaction,
  categories: string[]
): number {
  const items = transaction.lineItems.filter((item) =>
    categories.some((cat) => item.category.includes(cat))
  );
  if (items.length === 0) return 0;
  const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  return totalQuantity > 0 ? totalAmount / totalQuantity : 0;
}

/**
 * Calculate product tax by categories and tax code
 */
function calculateProductTax(
  transaction: Transaction,
  categories: string[],
  taxCode: string
): number {
  return transaction.lineItems
    .filter((item) => categories.some((cat) => item.category.includes(cat)))
    .reduce((sum, item) => {
      const tax = item.lineTaxes
        .filter(
          (t) => t.taxCode.toUpperCase() === taxCode && t.grossNetFlag === 'N'
        )
        .reduce((taxSum, t) => taxSum + t.amount, 0);
      return sum + tax;
    }, 0);
}

/**
 * Calculate product amount excluding all taxes
 */
function calculateProductAmountExTaxes(
  transaction: Transaction,
  categories: string[]
): number {
  const amount = calculateProductAmount(transaction, categories);
  const allTaxes = transaction.lineItems
    .filter((item) => categories.some((cat) => item.category.includes(cat)))
    .reduce((sum, item) => {
      const itemTaxes = item.lineTaxes
        .filter((t) => t.grossNetFlag === 'N')
        .reduce((taxSum, t) => taxSum + t.amount, 0);
      return sum + itemTaxes;
    }, 0);
  return amount - allTaxes;
}

/**
 * Calculate product line item discount
 */
function calculateProductDiscount(
  transaction: Transaction,
  categories: string[]
): number {
  return transaction.lineItems
    .filter((item) => categories.some((cat) => item.category.includes(cat)))
    .reduce((sum, item) => sum + item.discAmount, 0);
}

/**
 * Calculate product line item gross (retail amount)
 */
function calculateProductGross(
  transaction: Transaction,
  categories: string[]
): number {
  return transaction.lineItems
    .filter((item) => categories.some((cat) => item.category.includes(cat)))
    .reduce((sum, item) => sum + item.retailAmount, 0);
}

/**
 * Calculate product retail/posted PPU
 */
function calculateProductRetailPPU(
  transaction: Transaction,
  categories: string[]
): number {
  const items = transaction.lineItems.filter((item) =>
    categories.some((cat) => item.category.includes(cat))
  );
  if (items.length === 0) return 0;
  const totalRetail = items.reduce((sum, item) => sum + item.retailAmount, 0);
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  return totalQuantity > 0 ? totalRetail / totalQuantity : 0;
}

/**
 * Calculate all taxes for a transaction
 */
function calculateAllTaxes(transaction: Transaction): number {
  let total = 0;

  // From line items
  transaction.lineItems.forEach((item) => {
    item.lineTaxes.forEach((tax) => {
      if (tax.grossNetFlag === 'N') {
        total += tax.amount;
      }
    });
  });

  // From transaction taxes
  transaction.transTaxes.forEach((tax) => {
    if (tax.grossNetFlag === 'N') {
      total += tax.amount;
    }
  });

  return total;
}

/**
 * Transform transactions with selected columns
 */
export function transformWithSelectedColumns(
  transactions: Transaction[],
  selectedColumns: string[]
): Record<string, ColumnValue>[] {
  const columnsToUse =
    selectedColumns.length > 0 ? selectedColumns : DEFAULT_COLUMNS;

  return transactions.map((transaction) => {
    const row: Record<string, ColumnValue> = {};

    columnsToUse.forEach((columnName) => {
      const extractor = COLUMN_EXTRACTORS[columnName];
      if (extractor) {
        row[columnName] = extractor(transaction);
      } else {
        row[columnName] = null; // Column not found
      }
    });

    return row;
  });
}

/**
 * Parse column names from comma-separated string
 */
export function parseColumnNames(columnsParam?: string): string[] {
  if (!columnsParam) return DEFAULT_COLUMNS;
  return columnsParam
    .split(',')
    .map((col) => col.trim())
    .filter((col) => col.length > 0);
}
