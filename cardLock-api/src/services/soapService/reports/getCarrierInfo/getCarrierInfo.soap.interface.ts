
export interface GetCarrierInfoRequest {
  clientId: string;
}

export interface CarrierInfo {
  name: string;
  carrierId: string;
  locationGroups: boolean;
}

export interface GetCarrierInfoResponse {
  success: boolean;
  carriers: CarrierInfo[];
  totalCount: number;
  message?: string;
}

export interface GetCarrierInfoError {
  success: false;
  error: {
    message: string;
    code: string;
  };
}