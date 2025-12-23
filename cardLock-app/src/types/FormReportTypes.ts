export type ScheduleType =
  | ""
  | "daily"
  | "weekly"
  | "biweekly"
  | "monthly"
  | "quarterly"
  | "yearly";

type YesNo = "yes" | "no";

export interface FormData {
  startDate: string;
  endDate: string;
  reportName: string | "";
  exportFormat: string;
  scheduleReport: "yes" | "no";
  selectedScheduleType: ScheduleType;
  emailAddress: string;
  includeEmail: YesNo;
  selectedMatchBySections: string[];
  displayFeatureOptions: string[];
  showEntireCardNumber: boolean;
  showOnlyNegativeAmounts: boolean;
  currency: string;
  dailyTime?: string;
  weeklyDay?: string;
  biweeklyDay?: string;
  monthly?: string;
  quarterlyMonth?: string;
  quarterlyDay?: string;
  yearlyMonth?: string;
  yearlyDay?: string;
  cardHolderList?: string;
  cardNumberList?: string;
  unitList?: string;
  driverIdList?: string;
  odometerMin?: string;
  odometerMax?: string;
  subFleetList?: string;
  purchaseItemsList?: string;
  otherInfoList?: string;
  policyList?: string;
  city?: string;
  stateProvinceList?: string;
  countrySelection?: string;
  invoiceNumberList?: string;
  fundingType?: string;
  // NEW FIELDS
  chainId?: string;
  locationId?: string;
  contract?: string;
  cityExactMatch?: boolean;
  invoiceExactMatch?: boolean;
  arNumber?: string;
  [key: string]: string | string[] | boolean | undefined;
}

export interface EditedFormData {
  startDate: string;
  endDate: string;
  reportName: string | "";
  exportFormat: string;
  scheduleReport: "yes" | "no";
  selectedScheduleType: ScheduleType;
  emailAddress: string;
  includeEmail: YesNo;
  selectedMatchBySections: string[];
  displayFeatureOptions: string[];
  showEntireCardNumber: boolean;
  showOnlyNegativeAmounts: boolean;
  currency: string;
  dailyTime?: string;
  weeklyDay?: string;
  biweeklyDay?: string;
  monthly?: string;
  quarterlyMonth?: string;
  quarterlyDay?: string;
  yearlyMonth?: string;
  yearlyDay?: string;
  cardHolderList?: string;
  cardNumberList?: string;
  unitList?: string;
  driverIdList?: string;
  odometerMin?: string;
  odometerMax?: string;
  subFleetList?: string;
  purchaseItemsList?: string;
  otherInfoList?: string;
  cityList?: string;
  stateProvinceList?: string;
  countrySelection?: string;
  invoiceNumberList?: string;
  fundingType?: string;
  // NEW FIELDS
  chainId?: string;
  locationId?: string;
  contract?: string;
  cityExactMatch?: boolean;
  invoiceExactMatch?: boolean;
  arNumber?: string;
  [key: string]: string | string[] | boolean | undefined;
}
export interface FieldConfig {
  name: string;
  label: string;
  type: string;
  required?: boolean;
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
}

export interface InputProps {
  name: string;
  label?: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
}

export interface RadioOption {
  value: string;
  label: string;
}

export interface RadioGroupProps {
  name: string;
  value: string;
  options: RadioOption[];
  onChange: (value: string) => void;
  className?: string;
}
export interface Option {
  value: string;
  label: string;
}

export interface BaseFieldConfig {
  name: string;
  label?: string;
  type: string;
  required?: boolean;
  placeholder?: string;
  helperText?: string;
  options?: Option[];
  isRange?: boolean;
}
