// src/services/soapService/reports/getTranRejects/getTranRejects.soap.interface.ts

export interface GetTranRejectsRequest {
  clientId: string;
  search: {
    startDate: string; // ISO 8601 format with timezone
    endDate: string;   // ISO 8601 format with timezone
    cardNum?: string;  // Optional filter
    invoice?: string;  // Optional filter
    locationId?: string; // Optional filter
  };
}

export interface RejectTransaction {
  tranDate: string;
  cardNum: string;
  invoice: string;
  locId: number;
  locName: string;
  locCity: string;
  locState: string;
  errorCode: number;
  errorDesc: string;
  unit?: string; // Can be null/nil
}

export interface GetTranRejectsResponse {
  success: boolean;
  rejects: RejectTransaction[];
  totalCount: number;
  message?: string;
}

export interface GetTranRejectsError {
  success: false;
  error: {
    message: string;
    code: string;
  };
}