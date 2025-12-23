import { FileText } from "lucide-react";

import CustomTransactionView from "../views/CustomTransactionView";

import SelectedColumnsTab from "../views/tabs/SelectedColumnsTab";
import SortSubtotalTab from "../views/tabs/SortSubtotalTab";
import SavedReportsTab from "../views/tabs/SavedReportsTab";
import type { ReportConfig } from "../../user/reports/types";
import TransactionReportTab from "../views/tabs/TransactionReportTab";

export const customTransactionConfig: ReportConfig = {
  key: "custom-transaction",
  label: "Custom Transaction",
  icon: FileText,
  view: CustomTransactionView,
  tabs: [
    {
      key: "transaction-report",
      label: "Transaction Report",
      component: TransactionReportTab,
    },
    {
      key: "selected-columns",
      label: "Selected Columns",
      component: SelectedColumnsTab,
    },
    {
      key: "sort-subtotal",
      label: "Sort | Subtotal | Column Order",
      component: SortSubtotalTab,
    },
    {
      key: "saved-reports",
      label: "Saved Reports",
      component: SavedReportsTab,
    },
  ],
};
