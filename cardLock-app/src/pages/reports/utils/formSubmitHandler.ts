import type { User } from "../../../types";
import type { FormData } from "../../../types/FormReportTypes";
import getReportDateRange from "./calculateReportDate";
import type {
  DisplayFeaturesData,
  MatchByData,
  NestedFormData,
  ScheduleData,
} from "./formDataTypes";

/**
 * Nested structure for match-by criteria
 */
export interface MatchByCriteria {
  cardHolder?: string;
  cardNumber?: string;
  unit?: string;
  driverId?: string;
  odometer?: {
    min?: string;
    max?: string;
  };
  subFleet?: string;
  purchaseItems?: string;
  otherInfo?: string;
  locationId?: boolean;
  exactMatch?: boolean;
  city?: string;
  stateProvince?: string;
  country?: string;
  invoiceNumber?: string;
  funding?: string;
}

/**
 * Schedule configuration
 */
export interface ScheduleConfig {
  scheduleReport?: "yes" | "no"; // ✅ add this line
  enabled?: boolean;
  type?: string;
  frequency?: {
    daily?: {
      time?: string;
    };
    weekly?: {
      day?: string;
    };
    biweekly?: {
      day?: string;
    };
    monthly?: {
      day?: string;
    };
    quarterly?: {
      month?: string;
      day?: string;
    };
    yearly?: {
      month?: string;
      day?: string;
    };
  };
  emailAddress?: string;
  includeEmail?: boolean;
}

const transformMatchByFields = (formData: FormData): MatchByData => {
  const matchBy: MatchByData = {};
  const selectedSections = formData.selectedMatchBySections || [];

  selectedSections.forEach((section) => {
    switch (section) {
      case "cardHolder":
        if (formData.cardHolderList) {
          matchBy.cardHolder = { cardHolderList: formData.cardHolderList };
        }
        break;

      case "cardNumber":
        if (formData.cardNumberList) {
          matchBy.cardNumber = { cardNumberList: formData.cardNumberList };
        }
        break;

      case "unit":
        if (formData.unitList) {
          matchBy.unit = { unitList: formData.unitList };
        }
        break;

      case "driverId":
        if (formData.driverIdList) {
          matchBy.driverId = { driverIdList: formData.driverIdList };
        }
        break;

      case "odometer":
        if (formData.odometerMin || formData.odometerMax) {
          matchBy.odometer = {
            odometerMin: formData.odometerMin ?? "",
            odometerMax: formData.odometerMax ?? "",
          };
        }
        break;

      case "subFleet":
        if (formData.subFleetList) {
          matchBy.subFleet = { subFleetList: formData.subFleetList };
        }
        break;

      case "purchaseItems":
        if (formData.purchaseItemsList) {
          matchBy.purchaseItems = {
            purchaseItemsList: formData.purchaseItemsList,
          };
        }
        break;

      case "otherInfo":
        if (formData.otherInfoList) {
          matchBy.otherInfo = { otherInfoList: formData.otherInfoList };
        }
        break;

      case "city":
        if (typeof formData.cityList === "string") {
          matchBy.city = { cityList: formData.cityList };
        }
        break;

      case "stateProvince":
        if (formData.stateProvinceList) {
          matchBy.stateProvince = {
            stateProvinceList: formData.stateProvinceList,
          };
        }
        break;

      case "country":
        if (formData.countrySelection) {
          matchBy.country = { countrySelection: formData.countrySelection };
        }
        break;

      case "invoiceNumber":
        if (formData.invoiceNumberList) {
          matchBy.invoiceNumber = {
            invoiceNumberList: formData.invoiceNumberList,
          };
        }
        break;

      case "funding":
        if (formData.fundingType) {
          matchBy.funding = { fundingType: formData.fundingType };
        }
        break;

      default:
        break;
    }
  });

  return matchBy;
};

/**
 * Transform display feature fields based on selected checkboxes
 */
const transformDisplayFeatures = (formData: FormData): DisplayFeaturesData => {
  const displayFeatures: DisplayFeaturesData = {};
  const selectedFeatures = formData.displayFeatureOptions || [];

  selectedFeatures.forEach((feature) => {
    switch (feature) {
      case "showEntireCardNumber":
        displayFeatures.showEntireCardNumber = formData.showEntireCardNumber;
        break;
      case "showOnlyNegativeAmounts":
        displayFeatures.showOnlyNegativeAmounts =
          formData.showOnlyNegativeAmounts;
        break;
      case "currency":
        displayFeatures.currency = formData.currency;
        break;
    }
  });

  return displayFeatures;
};

/**
 * Transform schedule configuration
 */
const transformScheduleConfig = (
  formData: FormData
): ScheduleConfig | undefined => {
  if (formData.scheduleReport !== "yes") {
    return undefined;
  }

  const scheduleConfig: ScheduleConfig = {
    enabled: true,

    type: formData.selectedScheduleType,
    emailAddress: formData.emailAddress,
    includeEmail: formData.includeEmail === "yes",
    frequency: {},
  };

  // Add frequency details based on schedule type
  switch (formData.selectedScheduleType) {
    case "daily":
      scheduleConfig.frequency!.daily = {
        time: formData.dailyTime,
      };
      break;

    case "weekly":
      scheduleConfig.frequency!.weekly = {
        day: formData.weeklyDay,
      };
      break;

    case "biweekly":
      scheduleConfig.frequency!.biweekly = {
        day: formData.biweeklyDay,
      };
      break;

    case "monthly":
      scheduleConfig.frequency!.monthly = {
        day: formData.monthly,
      };
      break;

    case "quarterly":
      scheduleConfig.frequency!.quarterly = {
        month: formData.quarterlyMonth,
        day: formData.quarterlyDay,
      };
      break;

    case "yearly":
      scheduleConfig.frequency!.yearly = {
        month: formData.yearlyMonth,
        day: formData.yearlyDay,
      };
      break;

    default:
      break;
  }

  return scheduleConfig;
};

/**
 * Handle form submission and transform flat form data to nested structure
 * @param flatFormData - The flat form data from state
 * @param user - The current user object
 * @returns Nested form data ready to send to backend
 */
export const handleFormSubmit = (
  flatFormData: FormData,
  user: User
): NestedFormData => {
  // Calculate date range based on report type
  const dateRange = getReportDateRange(
    flatFormData.scheduleReport,
    flatFormData.startDate,
    flatFormData.endDate,
    {
      selectedScheduleType: flatFormData.selectedScheduleType,
      dailyTime: flatFormData.dailyTime,
      weeklyDay: flatFormData.weeklyDay,
      biweeklyDay: flatFormData.biweeklyDay,
      monthly: flatFormData.monthly,
      quarterlyMonth: flatFormData.quarterlyMonth,
      quarterlyDay: flatFormData.quarterlyDay,
      yearlyMonth: flatFormData.yearlyMonth,
      yearlyDay: flatFormData.yearlyDay,
    }
  );

  // Transform match-by criteria (only selected checkboxes)
  const matchBy = transformMatchByFields(flatFormData);

  // Transform display features (only selected checkboxes)
  const displayFeatures = transformDisplayFeatures(flatFormData);

  // Transform schedule configuration
  const schedule = transformScheduleConfig(flatFormData);

  // Build the nested data structure
  const nestedData: NestedFormData = {
    reportType:
      flatFormData.scheduleReport === "yes" ? "scheduled" : "one-time",
    reportName: flatFormData.reportName || "",
    exportFormat: flatFormData.exportFormat || "",
    dateRange: {
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
    },
    matchBy,
    displayFeatures,
    user: {
      id: user.id,
      email: user.email,
      name: user.businessName ?? "",
    },
  };

  // Only add schedule if it exists
  if (schedule) {
    nestedData.schedule = {
      ...schedule,
      includeEmail: schedule.includeEmail ? "yes" : "no",
    } as ScheduleData;
  }

  // Log the transformed data (for debugging)
  console.log("Transformed Form Data:", JSON.stringify(nestedData, null, 2));
  console.log(
    "Selected Match By Sections:",
    flatFormData.selectedMatchBySections
  );
  console.log("Selected Display Features:", flatFormData.displayFeatureOptions);

  return nestedData;
};

/**
 * Validate form data before submission
 */
export const validateFormData = (formData: FormData): string[] => {
  const errors: string[] = [];

  // Required fields
  if (!formData.reportName) {
    errors.push("Report name is required");
  }

  if (!formData.exportFormat) {
    errors.push("Export format is required");
  }

  // Date validation for one-time reports
  if (formData.scheduleReport === "no") {
    if (!formData.startDate) {
      errors.push("Start date is required for one-time reports");
    }
    if (!formData.endDate) {
      errors.push("End date is required for one-time reports");
    }
  }

  // Schedule validation for scheduled reports
  if (formData.scheduleReport === "yes") {
    if (!formData.selectedScheduleType) {
      errors.push("Schedule type is required for scheduled reports");
    }

    if (formData.includeEmail === "yes" && !formData.emailAddress) {
      errors.push("Email address is required when email is enabled");
    }
  }

  return errors;
};

/**
 * Example usage in a React component:
 *
 * const handleSubmit = async (e: React.FormEvent) => {
 *   e.preventDefault();
 *
 *   // Validate form data
 *   const errors = validateFormData(formData);
 *   if (errors.length > 0) {
 *     console.error('Validation errors:', errors);
 *     return;
 *   }
 *
 *   // Transform the form data
 *   const nestedData = handleFormSubmit(formData, user);
 *
 *   // Send to backend
 *   try {
 *     const response = await fetch('/api/report', {
 *       method: 'POST',
 *       headers: {
 *         'Content-Type': 'application/json',
 *       },
 *       body: JSON.stringify(nestedData),
 *     });
 *
 *     if (response.ok) {
 *       console.log('Report submitted successfully');
 *       console.log('Match By Criteria:', nestedData.matchBy);
 *       console.log('Display Features:', nestedData.displayFeatures);
 *     }
 *   } catch (error) {
 *     console.error('Failed to submit report:', error);
 *   }
 * };
 */
