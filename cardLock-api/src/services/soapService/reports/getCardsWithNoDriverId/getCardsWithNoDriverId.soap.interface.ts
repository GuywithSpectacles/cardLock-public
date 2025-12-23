// src/services/soapService/reports/getCardsWithNoDriverId/getCardsWithNoDriverId.soap.interface.ts

export interface GetCardsWithNoDriverIdRequest {
  clientId: string;
  cardType?: string; // Optional card type filter
}

export interface GetCardsWithNoDriverIdResponse {
  success: boolean;
  cardNumbers: string[];
  totalCount: number;
  message?: string;
}

export interface GetCardsWithNoDriverIdError {
  success: false;
  error: {
    message: string;
    code: string;
  };
}