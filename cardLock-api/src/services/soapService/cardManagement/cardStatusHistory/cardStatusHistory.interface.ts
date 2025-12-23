// src/services/soapService/cardManagement/cardStatusHistory/cardStatusHistory.interface.ts

export interface GetCardStatusHistoryRequest {
  cardNumber: string;
  startDate?: string; // YYYY-MM-DD format
  endDate?: string;   // YYYY-MM-DD format
}

export interface CardStatusHistoryRecord {
  id: string;
  cardNumber: string;
  previousStatus: string;
  currentStatus: string;
  updatedOn: Date;
  userId: string;
  userName: string;
}

export interface GetCardStatusHistoryResponse {
  success: boolean;
  cardNumber: string;
  history: CardStatusHistoryRecord[];
  totalCount: number;
}