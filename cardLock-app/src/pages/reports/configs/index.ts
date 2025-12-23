import type { ReportConfig } from "../../user/reports/types";
import { cardStatusConfig } from "./cardStatusReportConfig";
import { customTransactionConfig } from "./customTransaction";
import { dealerTransactionConfig } from "./dealerTransactionConfig";
import { inclusiveCanadianFuelConfig } from "./exclusiveCanadianReport";
import { ExternalReportFormConfig } from "./externalReportConfig";
import { fixedCardExportConfig } from "./fixedCardExport";
import { FuelTaxConfig } from "./FuelTaxConfig";
import { provinceStatusConfig } from "./provinceStatusReport";
import { rejectTransactionConfig } from "./rejectTransactionReport";

export const reportConfigs: ReportConfig[] = [
  customTransactionConfig,
  FuelTaxConfig,
  dealerTransactionConfig,
  inclusiveCanadianFuelConfig,
  rejectTransactionConfig,
  fixedCardExportConfig,
  cardStatusConfig,
  provinceStatusConfig,
  ExternalReportFormConfig,
  // Add other report configs here as they are created
];

export const getReportConfig = (key: string): ReportConfig | undefined => {
  return reportConfigs.find((config) => config.key === key);
};

export const getDefaultReportKey = (): string => {
  return reportConfigs[0]?.key || "";
};
