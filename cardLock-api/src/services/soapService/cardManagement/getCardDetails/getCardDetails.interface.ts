// src/services/soapService/cardManagement/getCardDetails/getCardDetails.interface.ts

import type { CardV2Data } from '../../reports/getCardV2/getCardV2.soap.interface.js';

export interface GetCardDetailsRequest {
  cardNumber: string;
}

export interface GetCardDetailsResponse {
  success: boolean;
  data: CardV2Data;
}