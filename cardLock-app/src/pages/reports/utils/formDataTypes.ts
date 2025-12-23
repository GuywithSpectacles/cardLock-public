// Nested Form Data Structure Types

export interface TransactionReportData {
  startDate?: string;
  endDate?: string;
  reportName?: string;
  exportFormat?: string;
}

export interface ScheduleData {
  scheduleReport: "yes" | "no";
  selectedScheduleType?:
    | "daily"
    | "weekly"
    | "biweekly"
    | "quarterly"
    | "yearly"
    | "monthly"
    | "";
  daily?: {
    dailyTime: string;
  };
  weekly?: {
    weeklyDay: string;
  };
  biweekly?: {
    biweeklyDay: string;
  };
  monthly?: {
    monthly: string;
  };
  quarterly?: {
    quarterlyMonth: string;
    quarterlyDay: string;
  };
  yearly?: {
    yearlyMonth: string;
    yearlyDay: string;
  };
  includeEmail?: "yes" | "no";
  emailAddress?: string;
}

export interface MatchByData {
  selectedMatchBySection?: string;
  cardHolder?: {
    cardHolderList: string;
  };
  cardNumber?: {
    cardNumberList: string;
  };
  unit?: {
    unitList: string;
  };
  driverId?: {
    driverIdList: string;
  };
  odometer?: {
    odometerMin: string;
    odometerMax: string;
  };
  subFleet?: {
    subFleetList: string;
  };
  purchaseItems?: {
    purchaseItemsList: string;
  };
  otherInfo?: {
    otherInfoList: string;
  };
  city?: {
    cityList: string;
  };
  stateProvince?: {
    stateProvinceList: string;
  };
  country?: {
    countrySelection: string;
  };
  invoiceNumber?: {
    invoiceNumberList: string;
  };
  funding?: {
    fundingType: string;
  };
}

export interface DisplayFeaturesData {
  displayFeatureOption?: string;
  showEntireCardNumber?: boolean;
  showOnlyNegativeAmounts?: boolean;
  currency?: string;
}

export interface NestedFormData {
  reportType?: "scheduled" | "one-time";
  reportName?: string;
  exportFormat?: string;
  dateRange?: {
    startDate: string;
    endDate: string;
  };
  user?: {
    id: string;
    email: string;
    name: string;
  };
  transactionReport?: TransactionReportData;
  schedule?: ScheduleData;
  matchBy?: MatchByData;
  displayFeatures?: DisplayFeaturesData;
}
