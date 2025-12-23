// src/utils/stateProvinceVolumeMapper.interface.ts

export interface StateProvinceVolumeSummary {
  stateProvince: string;
  volume: number;
  amount: number;
  currency: string;
  unitMeasure: string; // Liters or Gallons
}

export interface StateProvinceVolumeReportData {
  carrier: string;
  contractId: number;
  carrierId: string;
  startDate: string;
  endDate: string;
  fuelType: string;
  totalRecords: number;
  byStateProvince: StateProvinceVolumeSummary[];
  totals: {
    volume: number;
    amount: number;
  };
  generatedAt: string;
}

export interface StateProvinceVolumeFilterOptions {
  currency?: 'CAD/Liters' | 'USD/Gallons';
  productType?: string;
  contract?: string;
}