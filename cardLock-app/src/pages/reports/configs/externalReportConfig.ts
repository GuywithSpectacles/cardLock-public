import { FileText } from "lucide-react";
import type { ReportConfig } from "../../user/reports/types";
import ExternalReportForm from "../components/externalReports";

export const ExternalReportFormConfig: ReportConfig = {
  key: "external-reports",
  label: "External Reports",
  icon: FileText,
  view: ExternalReportForm,
};
