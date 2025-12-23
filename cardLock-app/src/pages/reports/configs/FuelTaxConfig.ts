import { FileText } from "lucide-react";

import type { ReportConfig } from "../../user/reports/types";

import FuelTax from "../components/fuelTax";

export const FuelTaxConfig: ReportConfig = {
  key: "fuel-tax",
  label: "Fuel Tax",
  icon: FileText,
  view: FuelTax,
};
