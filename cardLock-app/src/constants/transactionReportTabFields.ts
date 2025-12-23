// Field Configuration Types
export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldConfig {
  name: string;
  label: string;
  type: "text" | "email" | "number" | "select" | "date" | "textarea";
  required: boolean;
  options?: FieldOption[];
  isDynamic?: boolean;
}

// Transaction Report Fields Configuration
export const transactionReportFields: FieldConfig[] = [
  {
    name: "startDate",
    label: "Start Date",
    type: "date",
    required: true,
  },
  {
    name: "endDate",
    label: "End Date",
    type: "date",
    required: true,
  },
  {
    name: "reportName",
    label: "Report Name",
    type: "text",
    required: false,
  },
  {
    name: "exportFormat",
    label: "Export Format",
    type: "select",
    required: true,
    options: [
      { value: "excel", label: "Excel" },
      { value: "csv", label: "CSV" },
      { value: "pdf", label: "PDF" },
    ],
  },
];
