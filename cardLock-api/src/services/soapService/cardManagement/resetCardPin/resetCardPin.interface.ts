// src/services/soapService/cardManagement/resetCardPin/resetCardPin.interface.ts

export interface ResetCardPinRequest {
  cardNumber: string;
  email: string;
}

export interface ResetCardPinResponse {
  success: boolean;
  message: string;
  pin: string;
}