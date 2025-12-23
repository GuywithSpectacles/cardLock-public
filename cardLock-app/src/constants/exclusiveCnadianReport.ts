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
export const PRODUCT_TYPE_OPTIONS: Option[] = [
  { value: "All Diesel Products", label: "All Diesel Products" },
  { value: "All Fuel Products", label: "All Fuel Products" },
  { value: "APRO - AUTO PROPANE", label: "APRO - AUTO PROPANE" },
  { value: "AVGS - AVIATION GAS", label: "AVGS - AVIATION GAS" },
  { value: "BDSL - BIO DIESEL - NEW", label: "BDSL - BIO DIESEL - NEW" },
  { value: "BPRP - MISC PROPANE", label: "BPRP - MISC PROPANE" },
  {
    value: "DEF  - DIESEL EXHAUST FLUID UREA",
    label: "DEF  - DIESEL EXHAUST FLUID UREA",
  },
  { value: "DSL  - DIESEL", label: "DSL  - DIESEL" },
  { value: "DSLM - MEXICO DIESEL", label: "DSLM - MEXICO DIESEL" },
  { value: "FURN - FURNACE OIL", label: "FURN - FURNACE OIL" },
  { value: "GAS  - GASOLINE", label: "GAS  - GASOLINE" },
  { value: "GASM - MEXICO GAS MAGNA", label: "GASM - MEXICO GAS MAGNA" },
  { value: "GASP - Premium Gas Mexico", label: "GASP - Premium Gas Mexico" },
  { value: "JET  - JET FUEL", label: "JET  - JET FUEL" },
  { value: "KERO - KEROSENE", label: "KERO - KEROSENE" },
  { value: "MDSL - MARKED DIESEL", label: "MDSL - MARKED DIESEL" },
  { value: "MGAS - TAX EXEMPT GAS", label: "MGAS - TAX EXEMPT GAS" },
  { value: "MRFR - MARKED RFR", label: "MRFR - MARKED RFR" },
  { value: "NGAS - NATURAL GAS", label: "NGAS - NATURAL GAS" },
  { value: "PROP - PROPANE", label: "PROP - PROPANE" },
  { value: "RFR  - REEFER", label: "RFR  - REEFER" },
  { value: "RFRM - THERMO", label: "RFRM - THERMO" },
  {
    value: "ULSD - ULTRA LOW SULFUR DIESEL",
    label: "ULSD - ULTRA LOW SULFUR DIESEL",
  },
];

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

export interface ExclusiveCanadianFormData {
  reportName: string;
  reportType: string;
  startDate: string;
  endDate: string;
  productType: string;
  currency: string;
  contracts: string;
  viewFormat: string;
  state: string;
  includeState: boolean;
  country: string;
  city: string;
  frequency: string;
  dailyTime: string;
  weeklyDays: string;
  biweeklyDay: string;
  monthlyDay: string;
  quarterlyStartMonth: string;
  quarterlyStartDay: string;
  yearlyMonth: string;
  yearlyDay: string;
  includeEmail: string;
  emailAddress: string;
  [key: string]: string | boolean;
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

export const STATE_OPTIONS: Option[] = [
  { value: "ALL", label: "ALL" },
  { value: "Alberta", label: "Alberta" },
  { value: "Arizona", label: "Arizona" },
  { value: "Arkansas", label: "Arkansas" },
  { value: "Alabama", label: "Alabama" },
  { value: "Alaska", label: "Alaska" },
  { value: "British Columbia", label: "British Columbia" },
  { value: "Connecticut", label: "Connecticut" },
  { value: "Colorado", label: "Colorado" },
  { value: "California", label: "California" },
  { value: "District of Columbia", label: "District of Columbia" },
  { value: "Delaware", label: "Delaware" },
  { value: "Florida", label: "Florida" },
  { value: "Georgia", label: "Georgia" },
  { value: "Hawaii", label: "Hawaii" },
  { value: "Indiana", label: "Indiana" },
  { value: "Illinois", label: "Illinois" },
  { value: "Idaho", label: "Idaho" },
  { value: "Iowa", label: "Iowa" },
  { value: "Kentucky", label: "Kentucky" },
  { value: "Kansas", label: "Kansas" },
  { value: "Louisiana", label: "Louisiana" },
  { value: "Manitoba", label: "Manitoba" },
  { value: "Montana", label: "Montana" },
  { value: "Mississippi", label: "Mississippi" },
  { value: "Missouri", label: "Missouri" },
  { value: "Minnesota", label: "Minnesota" },
  { value: "Michigan", label: "Michigan" },
  { value: "Maine", label: "Maine" },
  { value: "Maryland", label: "Maryland" },
  { value: "Massachusetts", label: "Massachusetts" },
  { value: "Newfoundland", label: "Newfoundland" },
  { value: "New Brunswick", label: "New Brunswick" },
  { value: "Nunavut", label: "Nunavut" },
  { value: "NW Territories", label: "NW Territories" },
  { value: "Nova Scotia", label: "Nova Scotia" },
  { value: "New York", label: "New York" },
  { value: "Nevada", label: "Nevada" },
  { value: "New Mexico", label: "New Mexico" },
  { value: "New Jersey", label: "New Jersey" },
  { value: "New Hampshire", label: "New Hampshire" },
  { value: "Nebraska", label: "Nebraska" },
  { value: "North Dakota", label: "North Dakota" },
  { value: "North Carolina", label: "North Carolina" },
  { value: "Ontario", label: "Ontario" },
  { value: "Oregon", label: "Oregon" },
  { value: "Oklahoma", label: "Oklahoma" },
  { value: "Ohio", label: "Ohio" },
  { value: "Prince Edward Island", label: "Prince Edward Island" },
  { value: "Pennsylvania", label: "Pennsylvania" },
  { value: "Quebec", label: "Quebec" },
  { value: "Rhode Island", label: "Rhode Island" },
  { value: "Saskatchewan", label: "Saskatchewan" },
  { value: "South Dakota", label: "South Dakota" },
  { value: "South Carolina", label: "South Carolina" },
  { value: "Tennessee", label: "Tennessee" },
  { value: "Texas", label: "Texas" },
  { value: "Utah", label: "Utah" },
  { value: "Vermont", label: "Vermont" },
  { value: "Virginia", label: "Virginia" },
  { value: "Washington", label: "Washington" },
  { value: "Wyoming", label: "Wyoming" },
  { value: "West Virginia", label: "West Virginia" },
  { value: "Wisconsin", label: "Wisconsin" },
  { value: "Yukon", label: "Yukon" },
];

export const VIEW_FORMAT_OPTIONS: Option[] = [
  { value: "PDF", label: "PDF" },
  { value: "CSV", label: "CSV" },
  { value: "Excel", label: "Excel" },
  { value: "Text", label: "Text" },
];

export const CONTRACTS_OPTIONS: Option[] = [
  { value: "All Contracts", label: "All Contracts" },
  {
    value: "8655 - SIGNATURE FUEL DISTRIBUTORS",
    label: "8655 - SIGNATURE FUEL DISTRIBUTORS",
  },
  {
    value: "8656 - SIGNATURE FUEL DISTRIBUTORS",
    label: "8656 - SIGNATURE FUEL DISTRIBUTORS",
  },
  {
    value: "10687 - SIGNATURE FUEL DISTRIBUTORS",
    label: "10687 - SIGNATURE FUEL DISTRIBUTORS",
  },
  {
    value: "10732 - SIGNATURE FUEL DISTRIBUTORS",
    label: "10732 - SIGNATURE FUEL DISTRIBUTORS",
  },
];

export const CURRENCY_OPTIONS: Option[] = [
  { value: "CAD", label: "CAD/Liters" },
  { value: "USD", label: "USD/Gallons" },
];

export const REPORT_TYPE_OPTIONS: Option[] = [
  { value: "scheduled", label: "Schedule Report" },
  { value: "immediate", label: "Immediate Report" },
];

export const SORT_BY_OPTIONS: Option[] = [
  { value: "transactionDate", label: "Transaction Date" },
  { value: "posDate", label: "POS Date" },
  { value: "cardNo", label: "Card No." },
];

export const COUNTRY_OPTIONS: Option[] = [{ value: "Canada", label: "Canada" }];

export const POLICY_OPTIONS: Option[] = [
  { value: "1", label: "Policy 1" },
  { value: "2", label: "Policy 2" },
];

export const FORM_SECTIONS: SectionConfig[] = [
  {
    title: "Select Schedule or Immediate Report",
    fields: [
      {
        name: "reportType",
        type: "radio",
        options: REPORT_TYPE_OPTIONS,
        required: true,
        showOnScheduled: true,
        showOnImmediate: true,
        gridColumn: "full",
      },
      {
        name: "reportName",
        type: "text",
        label: "Report Name",
        placeholder: "Report Name",
        required: true,
        showOnScheduled: true,
        showOnImmediate: false,
        gridColumn: "full",
      },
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
    ],
  },
  {
    title: "Display Features (Optional)",
    fields: [
      {
        name: "productType",
        label: "Product Type",
        type: "select",
        options: PRODUCT_TYPE_OPTIONS,
        showOnScheduled: true,
        showOnImmediate: true,
        gridColumn: "full",
      },
      {
        name: "currency",
        label: "Currency",
        type: "radio",
        options: CURRENCY_OPTIONS,
        required: false,
        showOnScheduled: true,
        showOnImmediate: true,
        gridColumn: "full",
      },
      {
        name: "contracts",
        label: "Contracts",
        type: "select",
        options: CONTRACTS_OPTIONS,
        placeholder: "Select contract",
        required: false,
        showOnScheduled: true,
        showOnImmediate: true,
        gridColumn: "half",
      },
      {
        name: "country",
        label: "Country",
        type: "radio",
        options: COUNTRY_OPTIONS,
        showOnScheduled: true,
        showOnImmediate: true,
        gridColumn: "full",
      },

      {
        name: "city",
        label: "City",
        type: "text",
        placeholder: "Enter city",
        showOnScheduled: true,
        showOnImmediate: true,
        gridColumn: "half",
      },
    ],
  },
  {
    title: "Match By (Optional)",
    fields: [
      {
        name: "state",
        label: "State/Province",
        type: "select",
        options: STATE_OPTIONS,
        placeholder: "Select state",
        showOnScheduled: true,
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

export const SCHEDULE_JOB_OPTIONS: ScheduleOption[] = [
  {
    value: "daily",
    label: "Daily",
    fields: [
      {
        name: "dailyTime",
        label: "Time",
        type: "text",
        required: true,
        placeholder: "0",
      },
    ],
  },
  {
    value: "weekly",
    label: "Weekly",
    fields: [
      {
        name: "weeklyDays",
        label: "Day",
        type: "select",
        required: true,
        options: [
          { value: "sunday", label: "Sunday" },
          { value: "monday", label: "Monday" },
          { value: "tuesday", label: "Tuesday" },
          { value: "wednesday", label: "Wednesday" },
          { value: "thursday", label: "Thursday" },
          { value: "friday", label: "Friday" },
          { value: "saturday", label: "Saturday" },
        ],
      },
    ],
  },
  {
    value: "biweekly",
    label: "BiWeekly",
    fields: [
      {
        name: "biweeklyDay",
        label: "Day",
        type: "select",
        required: true,
        options: [
          { value: "sunday", label: "Sunday" },
          { value: "monday", label: "Monday" },
          { value: "tuesday", label: "Tuesday" },
          { value: "wednesday", label: "Wednesday" },
          { value: "thursday", label: "Thursday" },
          { value: "friday", label: "Friday" },
          { value: "saturday", label: "Saturday" },
        ],
      },
    ],
  },
  {
    value: "monthly",
    label: "Monthly",
    fields: [
      {
        name: "monthlyDay",
        label: "Day",
        type: "select",
        required: true,
        options: Array.from({ length: 31 }, (_, i) => ({
          value: String(i + 1),
          label: String(i + 1),
        })),
      },
    ],
  },
  {
    value: "quarterly",
    label: "Quarterly",
    fields: [
      {
        name: "quarterlyStartMonth",
        label: "Month",
        type: "select",
        required: true,
        options: [
          { value: "1", label: "January" },
          { value: "2", label: "February" },
          { value: "3", label: "March" },
          { value: "4", label: "April" },
          { value: "5", label: "May" },
          { value: "6", label: "June" },
          { value: "7", label: "July" },
          { value: "8", label: "August" },
          { value: "9", label: "September" },
          { value: "10", label: "October" },
          { value: "11", label: "November" },
          { value: "12", label: "December" },
        ],
      },
      {
        name: "quarterlyStartDay",
        label: "Day",
        type: "select",
        required: true,
        options: Array.from({ length: 31 }, (_, i) => ({
          value: String(i + 1),
          label: String(i + 1),
        })),
      },
    ],
  },
  {
    value: "yearly",
    label: "Yearly",
    fields: [
      {
        name: "yearlyMonth",
        label: "Month",
        type: "select",
        required: true,
        options: [
          { value: "1", label: "January" },
          { value: "2", label: "February" },
          { value: "3", label: "March" },
          { value: "4", label: "April" },
          { value: "5", label: "May" },
          { value: "6", label: "June" },
          { value: "7", label: "July" },
          { value: "8", label: "August" },
          { value: "9", label: "September" },
          { value: "10", label: "October" },
          { value: "11", label: "November" },
          { value: "12", label: "December" },
        ],
      },
      {
        name: "yearlyDay",
        label: "Day",
        type: "select",
        required: true,
        options: Array.from({ length: 31 }, (_, i) => ({
          value: String(i + 1),
          label: String(i + 1),
        })),
      },
    ],
  },
];
