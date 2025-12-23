import { FileText } from "lucide-react";
import type { ReportConfig } from "../../user/reports/types";
import CardStatusReportForm from "../components/CardStatusReport";

export const cardStatusConfig: ReportConfig = {
  key: "card-status",
  label: "Card Status",
  icon: FileText,
  view: CardStatusReportForm,
};
