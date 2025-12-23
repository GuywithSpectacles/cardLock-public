// src/utils/fixedCardMapper.ts

import { FixedCardData } from '../services/soapService/reports/fixedCard/fixedCardService.js';
import { CardLimit, CardInfo } from '../services/soapService/reports/getCardV2/getCardV2.soap.interface.js';
import { Policy } from '../services/soapService/reports/getPolicyDescriptions/getPolicyDescriptions.soap.interface.js';
import { logger } from '../config/logger.js';

export interface FixedCardRow {
  'Card #': string;
  
  // C-Store/Groceries
  'Limit.C-Store/Groceries - Source': string;
  'Limit.C-Store/Groceries - Limit': number;
  'Limit.C-Store/Groceries - Hours': number;
  'Limit.C-Store/Groceries - Min Hours': number;
  
  // Contract ID
  'Card.Contract ID': number;
  
  // All other limits (Additives, Bio Diesel, etc.)
  'Limit.Additives - Source': string;
  'Limit.Additives - Limit': number;
  'Limit.Additives - Hours': number;
  'Limit.Additives - Min Hours': number;
  
  'Limit.Bio Diesel - Source': string;
  'Limit.Bio Diesel - Limit': number;
  'Limit.Bio Diesel - Hours': number;
  'Limit.Bio Diesel - Min Hours': number;
  
  'Limit.Brakes And Wheels - Source': string;
  'Limit.Brakes And Wheels - Limit': number;
  'Limit.Brakes And Wheels - Hours': number;
  'Limit.Brakes And Wheels - Min Hours': number;
  
  'Limit.Cash Advance - Source': string;
  'Limit.Cash Advance - Limit': number;
  'Limit.Cash Advance - Hours': number;
  'Limit.Cash Advance - Min Hours': number;
  
  // ... (all other limit categories)
  
  // Prompts
  'Prompt.Billing ID - Source': string;
  'Prompt.Billing ID - Validation Type': string;
  'Prompt.Billing ID - Validation': string;
  
  // ... (all other prompts)
  
  // Card metadata
  'Card.Card Assignment (Driver or Vehicle)': string;
  'Card.Card Overrides': number;
  'Card.Card Status': string;
  'Card.Created On': string;
  'Card.Driver Message': string;
  'Card.Hand Enter': string;
  'Card.Last Transaction Number': number;
  'Card.Last Updated On': string;
  'Card.Last Used On': string;
  'Card.Limit Source': string;
  'Card.Location Source': string;
  'Card.Mailer Language': string;
  'Card.Payroll Status': string;
  'Card.Policy': number;
  'Card.Policy Description': string;
  'Card.Prompt Source': string;
  
  // Refreshing Limits
  'Card.Refreshing Limit: Daily Amount': number;
  'Card.Refreshing Limit: Daily Transaction Count': number;
  'Card.Refreshing Limit: Monthly Amount': number;
  'Card.Refreshing Limit: Monthly Transaction Count': number;
  'Card.Refreshing Limit: Source': string;
  'Card.Refreshing Limit: Weekly Amount': number;
  'Card.Refreshing Limit: Weekly Transaction Count': number;
  
  // SmartFunds
  'Card.SmartFunds:ACH Transfer': string;
  'Card.SmartFunds:ATM Transfer': string;
  'Card.SmartFunds:Check Transfer': string;
  'Card.SmartFunds:Debit Transfer': string;
  'Card.SmartFunds:Wire Transfer': string;
  
  'Card.Time Restriction Source': string;
  'Card.X-Ref': string;
}

// Mapping of category names from API to report column names
const LIMIT_CATEGORY_MAP: Record<string, string> = {
  'C-STORE': 'C-Store/Groceries',
  'ADDITIVES': 'Additives',
  'BIODIESEL': 'Bio Diesel',
  'BRAKES': 'Brakes And Wheels',
  'CASH': 'Cash Advance',
  'CLOTHING': 'Clothing',
  'COUPON': 'Coupon',
  'DEFCONT': 'Def Container',
  'DIESEL': 'Diesel',
  'DEF': 'Diesel Exhaust Fluid Urea',
  'ELECTRON': 'Electronics',
  'FAX': 'Fax',
  'GASOLINE': 'Gasoline',
  'HARDWARE': 'Hardware/Accessories',
  'IDLEAIRE': 'Idleaire',
  'JETFUEL': 'Jet Fuel',
  'KEROSENE': 'Kerosene',
  'LABOR': 'Labor',
  'LUMPER': 'Lumper',
  'MARKEDRF': 'Marked Rfr',
  'MISC': 'Miscellaneous Merchandise',
  'OIL': 'Oil',
  'PARTS': 'Parts',
  'PHONE': 'Phone Time',
  'REEFER': 'Reefer',
  'RESTAUR': 'Restaurant/Deli',
  'TAXEXDIE': 'Tax Exempt Diesel',
  'TAXEXGAS': 'Tax Exempt Gas',
  'ULSD': 'Ultra Low Sulfur Diesel',
};

// Mapping of info IDs to prompt names
const PROMPT_INFO_MAP: Record<string, string> = {
  'BILL': 'Billing ID',
  'CNUM': 'Control Number',
  'DLST': 'Driver License State',
  'DRVN': 'Driver Name',
  'FINI': 'First Initial',
  'HUBO': 'Hubometer',
  'LNAM': 'Last Name',
  'ODOM': 'Odometer',
  'PONO': 'P.O. Number',
  'PPIN': 'Personal ID Number',
  'SUBF': 'Subfleet Identifier',
  'TRLR': 'Trailer Number',
  'TRIP': 'Trip Number',
  'TLIC': 'Truck License',
  'TLST': 'Truck License State',
  'UNIT': 'Unit Number',
};

/**
 * Get all column names for Fixed Card report
 * This ensures frontend always knows the structure
 */
export function getFixedCardColumns(): string[] {
  const columns: string[] = ['Card #'];

  // Add all limit columns (4 columns per category)
  Object.values(LIMIT_CATEGORY_MAP).forEach((categoryName) => {
    columns.push(
      `Limit.${categoryName} - Source`,
      `Limit.${categoryName} - Limit`,
      `Limit.${categoryName} - Hours`,
      `Limit.${categoryName} - Min Hours`
    );
  });

  // Add Contract ID
  columns.push('Card.Contract ID');

  // Add all prompt columns (3 columns per prompt)
  Object.values(PROMPT_INFO_MAP).forEach((promptName) => {
    columns.push(
      `Prompt.${promptName} - Source`,
      `Prompt.${promptName} - Validation Type`,
      `Prompt.${promptName} - Validation`
    );
  });

  // Add card metadata columns
  columns.push(
    'Card.Card Assignment (Driver or Vehicle)',
    'Card.Card Overrides',
    'Card.Card Status',
    'Card.Created On',
    'Card.Driver Message',
    'Card.Hand Enter',
    'Card.Last Transaction Number',
    'Card.Last Updated On',
    'Card.Last Used On',
    'Card.Limit Source',
    'Card.Location Source',
    'Card.Mailer Language',
    'Card.Payroll Status',
    'Card.Policy',
    'Card.Policy Description',
    'Card.Prompt Source',
    'Card.Time Restriction Source',
    'Card.X-Ref'
  );

  // Add refreshing limit columns
  columns.push(
    'Card.Refreshing Limit: Daily Amount',
    'Card.Refreshing Limit: Daily Transaction Count',
    'Card.Refreshing Limit: Monthly Amount',
    'Card.Refreshing Limit: Monthly Transaction Count',
    'Card.Refreshing Limit: Source',
    'Card.Refreshing Limit: Weekly Amount',
    'Card.Refreshing Limit: Weekly Transaction Count'
  );

  // Add SmartFunds columns
  columns.push(
    'Card.SmartFunds:ACH Transfer',
    'Card.SmartFunds:ATM Transfer',
    'Card.SmartFunds:Check Transfer',
    'Card.SmartFunds:Debit Transfer',
    'Card.SmartFunds:Wire Transfer'
  );

  return columns;
}

/**
 * Generate empty CSV with just column headers
 * Used when no data is available
 */
export function generateEmptyCSV(): string {
  const columns = getFixedCardColumns();
  return columns.join(',') + '\n';
}

/**
 * Transform fixed card data into report row
 */
export function transformToFixedCardRow(
  cardData: FixedCardData,
  policyMap: Map<number, Policy>
): FixedCardRow {
  const { cardDescription, refreshingLimits, cardDetails } = cardData;
  
  // Initialize row with default values
  const row: any = {
    'Card #': cardDescription.cardNumber,
  };

  // Add all limit columns with defaults
  Object.values(LIMIT_CATEGORY_MAP).forEach((categoryName) => {
    row[`Limit.${categoryName} - Source`] = '';
    row[`Limit.${categoryName} - Limit`] = 0;
    row[`Limit.${categoryName} - Hours`] = 0;
    row[`Limit.${categoryName} - Min Hours`] = 0;
  });

  // Add all prompt columns with defaults
  Object.values(PROMPT_INFO_MAP).forEach((promptName) => {
    row[`Prompt.${promptName} - Source`] = '';
    row[`Prompt.${promptName} - Validation Type`] = '';
    row[`Prompt.${promptName} - Validation`] = '';
  });

  // If we have card details, populate the data
  if (cardDetails) {
    const { header, infos, limits } = cardDetails;

    // Populate limits
    if (limits && limits.length > 0) {
      limits.forEach((limit: CardLimit) => {
        const categoryName = LIMIT_CATEGORY_MAP[limit.category.toUpperCase()];
        if (categoryName) {
          row[`Limit.${categoryName} - Source`] = limit.source || '';
          row[`Limit.${categoryName} - Limit`] = limit.limit || 0;
          row[`Limit.${categoryName} - Hours`] = limit.hours || 0;
          row[`Limit.${categoryName} - Min Hours`] = limit.minHours || 0;
        }
      });
    }

    // Populate prompts (infos)
    if (infos && infos.length > 0) {
      infos.forEach((info: CardInfo) => {
        const promptName = PROMPT_INFO_MAP[info.infoId.toUpperCase()];
        if (promptName) {
          row[`Prompt.${promptName} - Source`] = header.infoSource || '';
          row[`Prompt.${promptName} - Validation Type`] = info.validationType || '';
          row[`Prompt.${promptName} - Validation`] = info.matchValue || '';
        }
      });
    }

    // Get policy description
    const policy = policyMap.get(header.policyNumber);
    const policyDescription = policy?.description || '';

    // Populate card metadata
    row['Card.Contract ID'] = 0; // Contract ID not available in getCardV2
    row['Card.Card Assignment (Driver or Vehicle)'] = ''; // Not in API
    row['Card.Card Overrides'] = header.override || 0;
    row['Card.Card Status'] = header.status || '';
    row['Card.Created On'] = ''; // Not in API response
    row['Card.Driver Message'] = ''; // Not in API
    row['Card.Hand Enter'] = header.handEnter || '';
    row['Card.Last Transaction Number'] = header.lastTransaction || 0;
    row['Card.Last Updated On'] = ''; // Not in API
    row['Card.Last Used On'] = header.lastUsedDate || '';
    row['Card.Limit Source'] = header.limitSource || '';
    row['Card.Location Source'] = header.locationSource || '';
    row['Card.Mailer Language'] = ''; // Not in API
    row['Card.Payroll Status'] = header.payrollStatus || '';
    row['Card.Policy'] = header.policyNumber || 0;
    row['Card.Policy Description'] = policyDescription;
    row['Card.Prompt Source'] = header.infoSource || '';
    row['Card.Time Restriction Source'] = header.timeSource || '';
    row['Card.X-Ref'] = header.companyXRef || '';

    // SmartFunds settings
    row['Card.SmartFunds:ACH Transfer'] = header.payrollAch || '';
    row['Card.SmartFunds:ATM Transfer'] = header.payrollAtm || '';
    row['Card.SmartFunds:Check Transfer'] = header.payrollChk || '';
    row['Card.SmartFunds:Debit Transfer'] = header.payrollDebit || '';
    row['Card.SmartFunds:Wire Transfer'] = header.payrollWire || '';
  }

  // Populate refreshing limits
  if (refreshingLimits) {
    row['Card.Refreshing Limit: Daily Amount'] = refreshingLimits.dayAmtLimit || 0;
    row['Card.Refreshing Limit: Daily Transaction Count'] = refreshingLimits.dayCntLimit || 0;
    row['Card.Refreshing Limit: Monthly Amount'] = refreshingLimits.monAmtLimit || 0;
    row['Card.Refreshing Limit: Monthly Transaction Count'] = refreshingLimits.monCntLimit || 0;
    row['Card.Refreshing Limit: Source'] = 'CARD';
    row['Card.Refreshing Limit: Weekly Amount'] = refreshingLimits.weekAmtLimit || 0;
    row['Card.Refreshing Limit: Weekly Transaction Count'] = refreshingLimits.weekCntLimit || 0;
  } else {
    row['Card.Refreshing Limit: Daily Amount'] = 0;
    row['Card.Refreshing Limit: Daily Transaction Count'] = 0;
    row['Card.Refreshing Limit: Monthly Amount'] = 0;
    row['Card.Refreshing Limit: Monthly Transaction Count'] = 0;
    row['Card.Refreshing Limit: Source'] = '';
    row['Card.Refreshing Limit: Weekly Amount'] = 0;
    row['Card.Refreshing Limit: Weekly Transaction Count'] = 0;
  }

  return row as FixedCardRow;
}

/**
 * Generate complete Fixed Card report
 */
export async function generateFixedCardReport(
  cardDataMap: Map<string, FixedCardData>,
  policyMap: Map<number, Policy>
): Promise<FixedCardRow[]> {
  logger.info('Generating Fixed Card report', {
    totalCards: cardDataMap.size,
  });

  const rows: FixedCardRow[] = [];

  cardDataMap.forEach((cardData) => {
    try {
      const row = transformToFixedCardRow(cardData, policyMap);
      rows.push(row);
    } catch (error) {
      logger.error('Failed to transform card data to row', {
        cardNumber: cardData.cardDescription.cardNumber,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  });

  logger.info('Fixed Card report generated', {
    totalRows: rows.length,
  });

  return rows;
}