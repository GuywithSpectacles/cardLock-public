// src/services/soapService/reports/getChildTranRejects/getChildTranRejects.soap.interface.ts

export interface GetChildTranRejectsRequest {
  clientId: string;
  startDate: string; // ISO 8601 format with timezone
  endDate: string;   // ISO 8601 format with timezone
}

export interface RejectTransaction {
  carrierID: number;
  tranDate: string;
  cardNum: string;
  invoice: string;
  locId: number;
  locName: string;
  locCity: string;
  locState: string;
  errorCode: number;
  errorDesc: string;
}

export interface GetChildTranRejectsResponse {
  success: boolean;
  rejects: RejectTransaction[];
  totalCount: number;
  message?: string;
}

export interface GetChildTranRejectsError {
  success: false;
  error: {
    message: string;
    code: string;
  };
}