// src/services/soapService/reports/getCardDescriptions/getCardDescriptions.soap.interface.ts

export interface GetCardDescriptionsRequest {
  clientId: string;
  createdSince: string; // ISO 8601 datetime
}

export interface CardDescription {
  cardNumber: string;
  companyXRef: string | null;
}

export interface GetCardDescriptionsResponse {
  success: boolean;
  cards: CardDescription[];
  totalCount: number;
  message?: string;
}

export interface GetCardDescriptionsError {
  success: false;
  error: {
    message: string;
    code: string;
  };
}