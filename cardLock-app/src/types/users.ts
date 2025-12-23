export interface Client {
  id: number;
  businessName: string;
  email: string;
  signupDate: string;
  noOfCards: number;
  stateProvince: string;
  firstName: string; // Added to support rendering in UsersManagement
  lastName: string; // Added to support rendering in UsersManagement
}

// types/client.ts (or keep inside schemas/client.ts if you prefer)

// types/users.ts (or wherever)
export interface CreateClientData {
  businessName: string;
  email: string;
  address?: string;
  website?: string; // can be "" as well
  noOfCards?: number;
  currentSuppliers?: string;
  phoneCall?: string;
  contactNumber?: string;
  stateProvince?: string;
  margin?: string;
  marginCentsPerLiter?: number;
  estimatedFullVolume?: string;
  signupDate?: Date | string | null;
  notes?: string;
  [key: string]: any;
}

export interface UpdateClientData {
  businessName?: string;
  email?: string;
  address?: string;
  website?: string;
  noOfCards?: number;
  currentSuppliers?: string;
  phoneCall?: string;
  contactNumber?: string;
  stateProvince?: string;
  margin?: string;
  marginCentsPerLiter?: number;
  estimatedFullVolume?: string;
  signupDate?: Date | string | null;
  notes?: string;
  [key: string]: any;
}
