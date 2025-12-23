import { FileText } from "lucide-react";
import type { ReportConfig } from "../../user/reports/types";
import RejectTransactionReportForm from "../components/rejectTransactionReport";

export const rejectTransactionConfig: ReportConfig = {
  key: "reject-transaction",
  label: "Reject Transaction",
  icon: FileText,
  view: RejectTransactionReportForm,
};
