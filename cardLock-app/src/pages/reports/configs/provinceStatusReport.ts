import { FileText } from "lucide-react";
import type { ReportConfig } from "../../user/reports/types";

import ProvinceStatusReport from "../components/provinceStatusReport";

export const provinceStatusConfig: ReportConfig = {
  key: "volume-by-state",
  label: "Province Status",
  icon: FileText,
  view: ProvinceStatusReport,
};
