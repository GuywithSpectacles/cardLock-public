import { FileText } from "lucide-react";
import type { ReportConfig } from "../../user/reports/types";
import FixCardReport from "../components/fixCardReport";

export const fixedCardExportConfig: ReportConfig = {
  key: "fixed-card-export",
  label: "Fixed Card Export",
  icon: FileText,
  view: FixCardReport,
};
