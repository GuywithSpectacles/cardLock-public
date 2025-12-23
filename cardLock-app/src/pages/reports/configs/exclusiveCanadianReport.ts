import { FileText } from "lucide-react";
import type { ReportConfig } from "../../user/reports/types";
import ExclusiveCanadianReport from "../components/exclusiveCanadianReport";

export const inclusiveCanadianFuelConfig: ReportConfig = {
  key: "inclusive-canadian-fuel",
  label: "Inclusive Canadian Fuel",
  icon: FileText,
  view: ExclusiveCanadianReport,
};
