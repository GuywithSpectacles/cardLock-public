// src/services/soapService/reports/setCardV2/setCardV2.soap.interface.ts

import type { CardV2Data } from '../getCardV2/getCardV2.soap.interface.js';

export interface SetCardV2Request {
  clientId: string;
  card: CardV2Data;
}

export interface SetCardV2Response {
  success: boolean;
  message?: string;
}

export interface SetCardV2Error {
  success: false;
  error: {
    message: string;
    code: string;
  };
}