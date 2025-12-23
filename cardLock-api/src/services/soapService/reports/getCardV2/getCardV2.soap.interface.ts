// src/services/soapService/reports/getCardV2/getCardV2.soap.interface.ts

export interface GetCardV2Request {
  clientId: string;
  cardNumber: string;
}

export interface CardHeader {
  companyXRef: string | null;
  handEnter: string;
  infoSource: string;
  limitSource: string;
  locationOverride: number;
  locationSource: string;
  overrideAllLocations: boolean;
  originalStatus: string | null;
  payrollStatus: string;
  override: number;
  policyNumber: number;
  status: string;
  timeSource: string;
  lastUsedDate: string | null;
  lastTransaction: number | null;
  payrollUse: string;
  payrollAtm: string;
  payrollChk: string;
  payrollAch: string;
  payrollWire: string;
  payrollDebit: string;
}

export interface CardInfo {
  infoId: string;
  lengthCheck: boolean;
  matchValue: string | null;
  maximum: number;
  minimum: number;
  reportValue: string | null;
  validationType: string;
  value: number;
}

export interface CardLimit {
  category: string;
  hours: number;
  limit: number;
  minHours: number;
  source: string;
}

export interface CardV2Data {
  cardNumber: string;
  header: CardHeader;
  infos: CardInfo[];
  limits?: CardLimit[];
  locationGroups?: number[];
  timeRestrictions?: any[];
}

export interface GetCardV2Response {
  success: boolean;
  card: CardV2Data | null;
  message?: string;
}

export interface GetCardV2Error {
  success: false;
  error: {
    message: string;
    code: string;
  };
}