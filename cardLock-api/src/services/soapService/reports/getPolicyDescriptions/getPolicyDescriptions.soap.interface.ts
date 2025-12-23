// src/services/soapService/reports/getPolicyDescriptions/getPolicyDescriptions.soap.interface.ts

export interface GetPolicyDescriptionsRequest {
  clientId: string;
}

export interface Policy {
  contractId: number;
  description: string;
  policyNumber: number;
}

export interface GetPolicyDescriptionsResponse {
  success: boolean;
  policies: Policy[];
  totalCount: number;
  message?: string;
}

export interface GetPolicyDescriptionsError {
  success: false;
  error: {
    message: string;
    code: string;
  };
}