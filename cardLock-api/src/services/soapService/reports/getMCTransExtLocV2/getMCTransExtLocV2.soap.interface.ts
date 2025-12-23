// src/services/soapService/reports/getMCTransExtLocV2/getMCTransExtLocV2.soap.interface.ts

export interface GetMCTransExtLocV2Request {
  clientId: string;
  begDate: string; // ISO 8601 format with timezone
  endDate: string;   // ISO 8601 format with timezone
}

export interface LineTax {
  taxDescription: string;
  grossNetFlag: string;
  amount: number;
  taxClass?: string | null;
  deferralDate?: string | null;
  taxCode: string;
  exemptFlag: string;
  pstExemptAdjust: number;
  gstExemptAdjust: number;
}

export interface LineItem {
  amount: number;
  billingFlag: number;
  category: string;
  cmptAmount: number;
  cmptPPU: number;
  discAmount: number;
  discType?: string | null;
  fuelType: string;
  groupCategory: string;
  groupNumber: number;
  issuerDeal: number;
  issuerDealPPU: number;
  lineNumber: number;
  number: number;
  ppu: number;
  prodCD: string;
  quantity: number;
  retailPPU: number;
  retailAmount: number;
  serviceType: number;
  useType: number;
  lineTaxes: LineTax[];
}

export interface TransactionTax {
  taxDescription: string;
  grossNetFlag: string;
  amount: number;
  taxClass?: string | null;
  deferralDate?: string | null;
  exemptFlag: string;
  taxCode: string;
}

export interface TransactionInfo {
  type: string;
  value: string;
}

export interface MetaData {
  typeId: string;
  metaData: string;
  description: string;
}

export interface Transaction {
  ARBatchNumber: number;
  CPNRDeliveryTP: string;
  MCMultiCurrency: boolean;
  OPDataSource: string;
  POSDate: string;
  accountType: string;
  arNumber: string;
  authCode: string;
  billingCountry: number;
  billingCurrency: string;
  cardNumber: string;
  carrierFee: number;
  carrierId: string;
  contractId: number;
  conversionRate: number;
  country: number;
  discAmount: number;
  discType: string;
  fundedTotal: number;
  handEntered: boolean;
  inAddress: string;
  infos: TransactionInfo[];
  invoice: string;
  issuerDeal: number;
  issuerFee: number;
  issuerId: string;
  language: number;
  lineItems: LineItem[];
  locationChainId: number;
  locationCountry: number;
  locationCurrency: string;
  locationId: string;
  locationName: string;
  locationCity: string;
  locationState: string;
  locationZip: string;
  locationAddress: string;
  locationLongitude: string;
  locationLatitude: string;
  messageDLVD: string;
  metaData: MetaData[];
  netTotal: number;
  nonAreaFee: number;
  override: boolean;
  originalTransId: number;
  postDiscTax: number;
  preDiscTax: number;
  prefTotal: number;
  settleAmount: number;
  settleId: number;
  splitBilling: boolean;
  statementId: number;
  supplierId: string;
  suprFee: number;
  taxExemptAmount: number;
  terminalId: string;
  terminalType: string;
  transactionDate: string;
  transactionId: string;
  transactionType: number;
  transTaxes: TransactionTax[];
}

export interface GetMCTransExtLocV2Response {
  success: boolean;
  transactions: any[];
  totalCount: number;
  message?: string;
}

export interface GetMCTransExtLocV2Error {
  success: false;
  error: {
    message: string;
    code: string;
  };
}

// Helper type for date range requests
export interface TransactionDateRange {
  startDate: Date;
  endDate: Date;
  timezone?: string; // Default: 'America/Chicago' (CT)
}

// Parsed transaction summary
export interface TransactionSummary {
  totalTransactions: number;
  totalAmount: number;
  totalTax: number;
  totalQuantity: number;
  dateRange: {
    start: string;
    end: string;
  };
  currencies: string[];
  locations: {
    id: string;
    name: string;
    count: number;
  }[];
  fuelTypes: {
    type: string;
    quantity: number;
    amount: number;
  }[];
}