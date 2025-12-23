export interface FormErrors {
  [key: string]: string;
}

export interface Option {
  value: string;
  label: string;
}

export interface FieldConfig {
  name: string;
  label?: string;
  type: "text" | "select" | "date" | "radio" | "checkbox";
  required?: boolean;
  options?: Option[];
  placeholder?: string;
  showOnScheduled?: boolean;
  showOnImmediate?: boolean;
  gridColumn?: "full" | "half";
  minDate?: string;
  maxDate?: string;
}

export interface SectionConfig {
  title?: string;
  fields: FieldConfig[];
}

export interface ScheduleFieldConfig {
  name: string;
  label: string;
  type: "text" | "select" | "email";
  required: boolean;
  options?: Option[];
  placeholder?: string;
}

export interface ScheduleOption {
  value: "daily" | "weekly" | "biweekly" | "quarterly" | "yearly" | "monthly";
  label: string;
  fields: ScheduleFieldConfig[];
}

export interface ExternalReport {
  startDate: string;
  endDate: string;
  viewFormat: "CSV" | "PDF";
}

export interface DynamicButtonProps {
  label: string;
  onClick: () => void;
  variant: "primary" | "secondary";
  iconOnly?: boolean;
  icon?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}
export const VIEW_FORMAT_OPTIONS: Option[] = [
  { value: "PDF", label: "PDF" },
  { value: "CSV", label: "CSV" },
];

export const FORM_SECTIONS: SectionConfig[] = [
  {
    title: "Select Schedule or Immediate Report",
    fields: [
      {
        name: "startDate",
        label: "Start Date",
        type: "date",
        required: true,
        showOnScheduled: false,
        showOnImmediate: true,
        gridColumn: "half",
      },
      {
        name: "endDate",
        label: "End Date",
        type: "date",
        required: true,
        showOnScheduled: false,
        showOnImmediate: true,
        gridColumn: "half",
      },
      {
        name: "viewFormat",
        label: "View Format Type",
        type: "select",
        options: VIEW_FORMAT_OPTIONS,
        required: true,
        showOnScheduled: true,
        showOnImmediate: true,
        gridColumn: "half",
      },
    ],
  },
];
