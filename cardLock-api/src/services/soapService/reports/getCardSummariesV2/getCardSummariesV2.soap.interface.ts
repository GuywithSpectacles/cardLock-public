// src/services/soapService/reports/getCardSummariesV2/getCardSummariesV2.soap.interface.ts

export interface GetCardSummariesV2Request {
  clientId: string;
  payrUse: 'B' | 'P' | 'N'; // B = Both, P = Payroll Only, N = Company Only
  filter?: {
    type: string; // e.g., 'DRIVERNAME', 'STATUS', etc.
    searchParam: string; // e.g., 'A' for Active
  };
}

export interface CardSummary {
  cardNumber: string;
  policyNumber: number;
  companyXref: string;
  unitNumber: string;
  driverId: string;
  driverName: string;
  override: boolean;
  beingOverridden: boolean;
  status: string;
  payrollStatus: string;
  gpsid: string;
  vin: string;
  zid: string;
  infosrc: string;
  policySubfleet: string;
  cardSubfleet: string;
}

export interface GetCardSummariesV2Response {
  success: boolean;
  cards: CardSummary[];
  totalCount: number;
  message?: string;
}

export interface GetCardSummariesV2Error {
  success: false;
  error: {
    message: string;
    code: string;
  };
}