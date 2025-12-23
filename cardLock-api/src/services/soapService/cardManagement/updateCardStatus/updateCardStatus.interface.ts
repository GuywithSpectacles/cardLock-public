// src/services/soapService/cardManagement/updateCardStatus/updateCardStatus.interface.ts

export type CardStatus = 'ACTIVE' | 'HOLD' | 'INACTIVE';

export interface UpdateCardStatusRequest {
  cardNumber: string;
  status: CardStatus;
}

export interface UpdateCardStatusResponse {
  success: boolean;
  message: string;
  cardNumber: string;
  newStatus: CardStatus;
}