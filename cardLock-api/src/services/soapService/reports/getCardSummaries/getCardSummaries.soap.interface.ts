// src/services/soapService/reports/getCardSummaries/getCardSummaries.soap.interface.ts

export interface GetCardSummariesRequest {
  clientId: string;
  request?: {
    type?: string; // Search Type: NUMBER, XREF, UNIT, DRIVERID, DRIVERNAME, POLICY, GPSID, VIN, STATUS
    searchParam?: string; // Search parameter (e.g., 'A' for Active status)
    payrUse?: string; // 'B' = Both, 'P' = Payroll Only, 'N' = Company Only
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
  payrollUse: string;
  gpsid: string;
  vin: string;
  zid: string;
  infosrc: string;
  policySubfleet: string;
  cardSubfleet: string;
}

export interface GetCardSummariesResponse {
  success: boolean;
  cards: CardSummary[];
  totalCount: number;
  message?: string;
}

export interface GetCardSummariesError {
  success: false;
  error: {
    message: string;
    code: string;
  };
}