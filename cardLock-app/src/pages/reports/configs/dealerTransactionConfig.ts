import { FileText } from "lucide-react";
import type { ReportConfig } from "../../user/reports/types";
import DealerTransactionReport from "../components/DealerTransactionReport";

export const dealerTransactionConfig: ReportConfig = {
  key: "dealer-transaction",
  label: "Dealer Transaction",
  icon: FileText,
  view: DealerTransactionReport,
};
