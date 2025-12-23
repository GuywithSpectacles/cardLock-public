// src/services/soapService/reports/getCardRefreshingLimits/getCardRefreshingLimits.soap.interface.ts

export interface GetCardRefreshingLimitsRequest {
  clientId: string;
  cardNumber: string;
}

export interface CardRefreshingLimits {
  dayCntLimit: number;
  dayAmtLimit: number;
  weekCntLimit: number;
  weekAmtLimit: number;
  monCntLimit: number;
  monAmtLimit: number;
}

export interface GetCardRefreshingLimitsResponse {
  success: boolean;
  limits: CardRefreshingLimits | null;
  message?: string;
}

export interface GetCardRefreshingLimitsError {
  success: false;
  error: {
    message: string;
    code: string;
  };
}