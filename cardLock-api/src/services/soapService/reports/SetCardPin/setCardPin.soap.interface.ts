// src/services/soapService/reports/SetCardPin/setCardPin.soap.interface.ts

export interface SetCardPinRequest {
  clientId: string;
  cardNum: string;
  newPin: string;
}

export interface SetCardPinResponse {
  success: boolean;
  pin: string;
  message?: string;
}

export interface SetCardPinError {
  success: false;
  error: {
    message: string;
    code: string;
  };
}