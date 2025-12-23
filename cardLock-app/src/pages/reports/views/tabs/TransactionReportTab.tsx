import React, { useState, useEffect, useCallback, useRef } from "react";
import toast from "react-hot-toast";
import {
  transactionReportFields,
  type FieldConfig,
} from "../../../../constants/transactionReportTabFields";
import type {
  FormData,
  InputProps,
  ScheduleType,
} from "../../../../types/FormReportTypes";
import DisplayFeaturesSection from "../../components/transactionReport/DisplayFeaturesSection";
import MatchBySection from "../../components/transactionReport/MatchBySection";
import ReportTypeSection from "../../components/transactionReport/ReportTypeSectioon";
import { useAuth } from "../../../../context/AuthContext";
import {
  useReportContext,
  type Column,
} from "../../../../context/ReportContext";
import * as XLSX from "xlsx";
import {
  useRunTransactionReport,
  useRunScheduledReport,
  type RunReportParams,
  usePolicies,
  useCardsWithoutDriverID,
  useEditScheduledReport,
  type EditScheduledReportParams,
  useCardHolderNamesFetching,
} from "../../../../api/users";
import { initialReportData } from "../../data/reportColumnsData";

interface AxiosErrorLike {
  response?: {
    data?: {
      message?: string;
    };
  };
}

function getErrorMessage(error: unknown, fallback = "An error occurred") {
  if (error instanceof Error) return error.message;

  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof (error as AxiosErrorLike).response?.data?.message === "string"
  ) {
    return (error as AxiosErrorLike).response!.data!.message!;
  }

  return fallback;
}

interface TransactionReportTabProps {
  DynamicInput?: React.ComponentType<InputProps>;
  onTabChange?: (tabKey: string) => void;
}

type ScheduleParams = {
  weeklyDays?: string[];
  monthlyDay?: number;
  quarterlyStartMonth?: number;
  quarterlyStartDay?: number;
  yearlyMonth?: number;
  yearlyDay?: number;
};

type oneTimeParams = {
  reportName?: string;
  frequency?: string;
  timezone?: string;
  columns?: string;
  saveReport?: boolean;
  emailAddress?: string;
  showFullCardNumber?: boolean;
  showOnlyNegative?: boolean;
  currency?: string;
  sortBy?: string;
  cityExactMatch?: boolean;
  invoiceExactMatch?: boolean;
  policy?: string;
  cardNumber?: string;
  cardholder?: string;
  driverId?: string;
  unit?: string;
  subFleet?: string;
  odometerMin?: string | number;
  odometerMax?: string | number;
  otherInfos?: string;
  purchaseItems?: string;
  city?: string;
  stateProvince?: string;
  country?: string;
  invoice?: string;
  funding?: string;
  chain?: string;
  locationId?: string;
  contract?: string;
  arNumber?: string;
  weeklyDays?: string;
  monthlyDay?: number;
  quarterlyStartMonth?: number;
  quarterlyStartDay?: number;
  yearlyMonth?: number;
  yearlyDay?: number;
};

interface MockInputProps {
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

export interface Policy {
  contractId: number;
  description: string;
  policyNumber: number;
}
export interface CardHolderName {
  name: string;
  carrierId: string;
  locationGroups: boolean;
}
// Updated interface matching the API response
export interface EditingScheduledReport {
  id: string;
  userId: string;
  reportName: string;
  scheduleEnabled: boolean;
  frequency:
    | "daily"
    | "weekly"
    | "biweekly"
    | "monthly"
    | "quarterly"
    | "yearly";
  cronExpression: string;
  timezone: string;
  weeklyDays?: string[] | null;
  monthlyDay?: number | null;
  quarterlyStartMonth?: number | null;
  quarterlyStartDay?: number | null;
  yearlyMonth?: number | null;
  yearlyDay?: number | null;
  emailAddress?: string | null;
  filters?: {
    showFullCardNumber?: boolean;
    showOnlyNegative?: boolean;
    currency?: string;
    policy?: string;
    cardNumber?: string;
    cardholder?: string;
    driverId?: string;
    unit?: string;
    subFleet?: string;
    odometerMin?: number;
    odometerMax?: number;
    otherInfos?: string;
    purchaseItems?: string;
    locationId?: string;
    chain?: string;
    city?: string;
    cityExactMatch?: boolean;
    stateProvince?: string;
    country?: string;
    contract?: string;
    invoice?: string;
    invoiceExactMatch?: boolean;
    arNumber?: string;
    funding?: string;
  } | null;
  columns?: string[] | null;
  status: "active" | "inactive" | "paused";
  lastRunAt?: string | null;
  nextRunAt?: string | null;
  lastSuccessAt?: string | null;
  lastErrorMessage?: string | null;
  runCount: number;
  lastReportS3Key?: string | null;
  lastReportS3Url?: string | null;
  createdAt: string;
  updatedAt: string;
}

const TransactionReportTab: React.FC<TransactionReportTabProps> = ({
  DynamicInput,
  onTabChange,
}) => {
  const {
    editingReport,
    clearEditingReport,
    isRunMode,
    setIsRunMode,
    registerRunHandler,
    reportSaveHandler,
    selectedColumns,
    sharedFormData,
    setSharedFormData,
    getSelectedColumnNames,
    setSelectedColumns,
    setEditingReport,
    setRunReport,
    runReport,
    getSortByString,
  } = useReportContext();

  const { user } = useAuth();
  const runReportMutation = useRunTransactionReport();
  const runScheduledReportMutation = useRunScheduledReport();
  const editScheduledReportMutation = useEditScheduledReport();
  const { data: policies } = usePolicies();
  const { data: cardNumbers } = useCardsWithoutDriverID();
  const { data: cardHolders } = useCardHolderNamesFetching();
  const policyOptions = policies?.map((p: Policy) => ({
    value: p.policyNumber.toString(),
    label: `${p.policyNumber} `,
  }));
  const cardHolderOptions = cardHolders?.map((ch: CardHolderName) => ({
    value: ch.carrierId.toString(),
    label: `${ch.name} `,
  }));
  const cardNumberOptions = cardNumbers?.map((c: string) => ({
    value: c,
    label: c,
  }));

  const initialFormData: FormData = {
    startDate: "",
    endDate: "",
    reportName: "",
    exportFormat: "",
    scheduleReport: "no",
    selectedScheduleType: "",
    emailAddress: "",
    includeEmail: "no",
    selectedMatchBySections: [],
    displayFeatureOptions: [],
    showEntireCardNumber: false,
    showOnlyNegativeAmounts: false,
    currency: "",
    policy: "",
    chainId: "",
    locationId: "",
    contract: "",
    cityExactMatch: false,
    invoiceExactMatch: false,
    arNumber: "",
  };
  const hasInitializedColumns = useRef(false);

  useEffect(() => {
    if (hasInitializedColumns.current) return;

    const currentSelected = selectedColumns.filter((col) => col.selected);
    if (currentSelected.length === 0) {
      const defaultSelected = initialReportData.columns
        .filter((col) => col.selected)
        .map((col) => ({ ...col }));

      const defaultUnselected = initialReportData.columns
        .filter((col) => !col.selected)
        .map((col) => ({ ...col, selected: false }));

      setSelectedColumns([...defaultSelected, ...defaultUnselected]);
    }

    hasInitializedColumns.current = true;
  }, [selectedColumns, setSelectedColumns]);
  const [formData, setFormData] = useState<FormData>(
    sharedFormData || initialFormData
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isRunning, setIsRunning] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  useEffect(() => {
    if (sharedFormData) {
      setFormData((prev) => {
        const stringifiedPrev = JSON.stringify(prev);
        const stringifiedShared = JSON.stringify(sharedFormData);
        if (stringifiedPrev !== stringifiedShared) {
          return sharedFormData;
        }
        return prev;
      });
    }
  }, [sharedFormData]);

  // 2. Sync local → shared
  useEffect(() => {
    // Only update if there's an actual difference
    const formDataString = JSON.stringify(formData);
    const sharedDataString = JSON.stringify(sharedFormData);

    if (formDataString !== sharedDataString) {
      setSharedFormData(formData);
    }
  }, [formData]); // Remove setSharedFormData from dependencies

  useEffect(() => {
    // Only sync when editingReport changes (not when selectedColumns changes)
    if (!editingReport?.columns?.length) return;

    // Use a ref to track if we've already synced for this specific report
    const reportId = editingReport.id || JSON.stringify(editingReport.columns);

    // Create a unique key for this report to prevent re-syncing
    if (lastSyncedReportRef.current === reportId) {
      return;
    }

    const updatedColumns = initialReportData.columns.map((col) => ({
      ...col,
      selected: editingReport.columns!.includes(col.name),
    }));

    const selected = updatedColumns.filter((c) => c.selected);
    const unselected = updatedColumns.filter((c) => !c.selected);

    const orderedSelected = editingReport.columns
      .map((name) => selected.find((c) => c.name === name))
      .filter(Boolean) as Column[];

    setSelectedColumns([...orderedSelected, ...unselected]);

    // Mark this report as synced
    lastSyncedReportRef.current = reportId;
  }, [editingReport]); // Only depend on editingReport, NOT
  // selectedColumns
  useEffect(() => {
    // Only sync when editingReport changes (not when selectedColumns changes)
    if (!runReport?.columns?.length) return;

    // Use a ref to track if we've already synced for this specific report
    const reportId = runReport.id || JSON.stringify(runReport.columns);

    // Create a unique key for this report to prevent re-syncing
    if (lastSyncedReportRef.current === reportId) {
      return;
    }

    const updatedColumns = initialReportData.columns.map((col) => ({
      ...col,
      selected: runReport.columns!.includes(col.name),
    }));

    const selected = updatedColumns.filter((c) => c.selected);
    const unselected = updatedColumns.filter((c) => !c.selected);

    const orderedSelected = runReport.columns
      .map((name) => selected.find((c) => c.name === name))
      .filter(Boolean) as Column[];

    setSelectedColumns([...orderedSelected, ...unselected]);

    // Mark this report as synced
    lastSyncedReportRef.current = reportId;
  }, [runReport]); // Only depend on editingReport, NOT

  // Add this ref at the top with other refs:
  const lastSyncedReportRef = useRef<string | null>(null);

  // Also update the cleanup useEffect to reset the ref:
  useEffect(() => {
    return () => {
      setFormData(initialFormData);
      setErrors({});
      setIsRunning(false);
      setIsRunMode(false);
      setIsEditMode(false);
      lastSyncedReportRef.current = null; // Reset the sync tracking
    };
  }, []);

  // Separate effect for editing report - handles the new API response structure
  useEffect(() => {
    if (!editingReport) {
      setIsEditMode(false);
      return;
    }

    if (isRunMode) {
      setIsRunning(true);
      setIsEditMode(false);
    } else {
      setIsEditMode(true);
      setIsRunning(false);
    }

    const report = editingReport as EditingScheduledReport;
    const filters = report.filters || {};

    // Extract filter keys that are present for Match By sections
    const matchBySections: string[] = [];
    if (filters.cardNumber) matchBySections.push("cardNumber");
    if (filters.policy) matchBySections.push("policy");
    if (filters.cardholder) matchBySections.push("cardHolder");
    if (filters.driverId) matchBySections.push("driverId");
    if (filters.unit) matchBySections.push("unit");
    if (filters.subFleet) matchBySections.push("subFleet");
    if (filters.odometerMin !== undefined || filters.odometerMax !== undefined)
      matchBySections.push("odometer");
    if (filters.otherInfos) matchBySections.push("otherInfo");
    if (filters.purchaseItems) matchBySections.push("purchaseItems");
    if (filters.city) matchBySections.push("city");
    if (filters.stateProvince) matchBySections.push("stateProvince");
    if (filters.country) matchBySections.push("country");
    if (filters.invoice) matchBySections.push("invoiceNumber");
    if (filters.funding) matchBySections.push("funding");
    if (filters.chain) matchBySections.push("chain");
    if (filters.locationId) matchBySections.push("location");
    if (filters.contract) matchBySections.push("contract");
    if (filters.arNumber) matchBySections.push("arNumber");

    // Extract display feature options that are present
    const displayFeatureOptions: string[] = [];
    if (filters.showFullCardNumber)
      displayFeatureOptions.push("showEntireCardNumber");
    if (filters.showOnlyNegative)
      displayFeatureOptions.push("showOnlyNegativeAmounts");
    if (filters.currency) displayFeatureOptions.push("currency");
    // ✅ NEW: Calculate default dates (7 days ago to today) for one-time reports
    const getDefaultDates = () => {
      const today = new Date();
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(today.getDate() - 7);

      return {
        startDate: sevenDaysAgo.toISOString().split("T")[0],
        endDate: today.toISOString().split("T")[0],
      };
    };

    const defaultDates = getDefaultDates();
    const populatedData: FormData = {
      reportName: report.reportName || "",
      exportFormat: "CSV",
      scheduleReport: report.scheduleEnabled ? "yes" : "no",
      selectedScheduleType: report.frequency as ScheduleType,
      includeEmail: report.emailAddress ? "yes" : "no",
      emailAddress: report.emailAddress || "",

      // Schedule fields
      dailyTime: "",
      weeklyDay:
        report.weeklyDays && report.weeklyDays.length > 0
          ? report.weeklyDays[0]
          : "",
      biweeklyDay:
        report.weeklyDays && report.weeklyDays.length > 0
          ? report.weeklyDays[0]
          : "",
      monthly: report.monthlyDay?.toString() || "",
      quarterlyMonth: report.quarterlyStartMonth?.toString() || "",
      quarterlyDay: report.quarterlyStartDay?.toString() || "",
      yearlyMonth: report.yearlyMonth?.toString() || "",
      yearlyDay: report.yearlyDay?.toString() || "",

      // Match by sections
      selectedMatchBySections: matchBySections,
      cardHolderList: filters.cardholder || "",
      cardNumberList: filters.cardNumber || "",
      policyList: filters.policy || "",
      unitList: filters.unit || "",
      driverIdList: filters.driverId || "",
      odometerMin: filters.odometerMin?.toString() || "",
      odometerMax: filters.odometerMax?.toString() || "",
      subFleetList: filters.subFleet || "",
      purchaseItemsList: filters.purchaseItems || "",
      otherInfoList: filters.otherInfos || "",
      city: filters.city || "",
      stateProvinceList: filters.stateProvince || "",
      countrySelection: filters.country || "",
      invoiceNumberList: filters.invoice || "",
      fundingType: filters.funding || "",
      chainId: filters.chain || "",
      locationId: filters.locationId || "",
      contract: filters.contract || "",
      arNumber: filters.arNumber || "",
      startDate: !report.scheduleEnabled ? defaultDates.startDate : "",
      endDate: !report.scheduleEnabled ? defaultDates.endDate : "",
      // Display features
      displayFeatureOptions: displayFeatureOptions,
      showEntireCardNumber: filters.showFullCardNumber || false,
      showOnlyNegativeAmounts: filters.showOnlyNegative || false,
      currency: filters.currency || "",
      cityExactMatch: filters.cityExactMatch || false,
      invoiceExactMatch: filters.invoiceExactMatch || false,
    };

    setFormData(populatedData);
    setSharedFormData(populatedData);

    lastSyncedReportRef.current = null;
  }, [editingReport, isRunMode]);
  useEffect(() => {
    if (!runReport) {
      setIsEditMode(false);
      return;
    }

    // Check if it's run mode or edit mode
    if (isRunMode) {
      setIsRunning(true);
      setIsEditMode(false);
    } else {
      setIsEditMode(true);
      setIsRunning(false);
    }

    const report = runReport as EditingScheduledReport;
    const filters = report.filters || {};

    // Extract filter keys that are present for Match By sections
    const matchBySections: string[] = [];
    if (filters.cardNumber) matchBySections.push("cardNumber");
    if (filters.policy) matchBySections.push("policy");
    if (filters.cardholder) matchBySections.push("cardHolder");
    if (filters.driverId) matchBySections.push("driverId");
    if (filters.unit) matchBySections.push("unit");
    if (filters.subFleet) matchBySections.push("subFleet");
    if (filters.odometerMin !== undefined || filters.odometerMax !== undefined)
      matchBySections.push("odometer");
    if (filters.otherInfos) matchBySections.push("otherInfo");
    if (filters.purchaseItems) matchBySections.push("purchaseItems");
    if (filters.city) matchBySections.push("city");
    if (filters.stateProvince) matchBySections.push("stateProvince");
    if (filters.country) matchBySections.push("country");
    if (filters.invoice) matchBySections.push("invoiceNumber");
    if (filters.funding) matchBySections.push("funding");
    if (filters.chain) matchBySections.push("chain");
    if (filters.locationId) matchBySections.push("location");
    if (filters.contract) matchBySections.push("contract");
    if (filters.arNumber) matchBySections.push("arNumber");
    const getDefaultDates = () => {
      const today = new Date();
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(today.getDate() - 7);

      return {
        startDate: sevenDaysAgo.toISOString().split("T")[0],
        endDate: today.toISOString().split("T")[0],
      };
    };

    const defaultDates = getDefaultDates();
    // Extract display feature options that are present
    const displayFeatureOptions: string[] = [];
    if (filters.showFullCardNumber)
      displayFeatureOptions.push("showEntireCardNumber");
    if (filters.showOnlyNegative)
      displayFeatureOptions.push("showOnlyNegativeAmounts");
    if (filters.currency) displayFeatureOptions.push("currency");

    const populatedData: FormData = {
      reportName: report.reportName || "",
      exportFormat: "CSV",
      scheduleReport: report.scheduleEnabled ? "yes" : "no",
      selectedScheduleType: report.frequency as ScheduleType,
      includeEmail: report.emailAddress ? "yes" : "no",
      emailAddress: report.emailAddress || "",

      // Schedule fields
      dailyTime: "",
      weeklyDay:
        report.weeklyDays && report.weeklyDays.length > 0
          ? report.weeklyDays[0]
          : "",
      biweeklyDay:
        report.weeklyDays && report.weeklyDays.length > 0
          ? report.weeklyDays[0]
          : "",
      monthly: report.monthlyDay?.toString() || "",
      quarterlyMonth: report.quarterlyStartMonth?.toString() || "",
      quarterlyDay: report.quarterlyStartDay?.toString() || "",
      yearlyMonth: report.yearlyMonth?.toString() || "",
      yearlyDay: report.yearlyDay?.toString() || "",

      // Match by sections
      selectedMatchBySections: matchBySections,
      cardHolderList: filters.cardholder || "",
      cardNumberList: filters.cardNumber || "",
      policyList: filters.policy || "",
      unitList: filters.unit || "",
      driverIdList: filters.driverId || "",
      odometerMin: filters.odometerMin?.toString() || "",
      odometerMax: filters.odometerMax?.toString() || "",
      subFleetList: filters.subFleet || "",
      purchaseItemsList: filters.purchaseItems || "",
      otherInfoList: filters.otherInfos || "",
      city: filters.city || "",
      stateProvinceList: filters.stateProvince || "",
      countrySelection: filters.country || "",
      invoiceNumberList: filters.invoice || "",
      fundingType: filters.funding || "",
      chainId: filters.chain || "",
      locationId: filters.locationId || "",
      contract: filters.contract || "",
      arNumber: filters.arNumber || "",

      // Display features
      displayFeatureOptions: displayFeatureOptions,
      showEntireCardNumber: filters.showFullCardNumber || false,
      showOnlyNegativeAmounts: filters.showOnlyNegative || false,
      currency: filters.currency || "",
      cityExactMatch: filters.cityExactMatch || false,
      invoiceExactMatch: filters.invoiceExactMatch || false,

      // These are not in editing mode
      startDate: !report.scheduleEnabled ? defaultDates.startDate : "",
      endDate: !report.scheduleEnabled ? defaultDates.endDate : "",
    };

    setFormData(populatedData);
  }, [runReport, isRunMode]);
  interface ReportExportData {
    data: Record<string, unknown>[];
    columns?: string[];
  }
  const createExcelFile = (jsonData: ReportExportData) => {
    if (!jsonData || !jsonData.data) {
      console.error("Invalid JSON data received for Excel export:", jsonData);
      return;
    }

    const { data, columns } = jsonData;

    const worksheet = XLSX.utils.json_to_sheet(data);

    if (columns && columns.length > 0) {
      worksheet["!cols"] = columns.map(() => ({ wch: 15 }));
    }

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Report");

    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });

    const blob = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const fileURL = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = fileURL;
    link.download = `transaction_report_${new Date().toISOString().split("T")[0]}.xlsx`;
    link.click();

    URL.revokeObjectURL(fileURL);
  };

  const handleInputChange = (
    name: string,
    eOrValue:
      | string
      | Date
      | boolean
      | React.ChangeEvent<
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >
  ) => {
    let finalValue: string | boolean;

    if (typeof eOrValue === "string") {
      finalValue = eOrValue;
    } else if (typeof eOrValue === "boolean") {
      finalValue = eOrValue;
    } else if (eOrValue instanceof Date) {
      finalValue = eOrValue.toISOString().split("T")[0];
    } else if (eOrValue && "target" in eOrValue) {
      if (eOrValue.target.type === "checkbox") {
        finalValue = (eOrValue.target as HTMLInputElement).checked;
      } else {
        finalValue = eOrValue.target.value;
      }
    } else {
      finalValue = "";
    }

    const updatedFormData = { ...formData, [name]: finalValue };
    setFormData(updatedFormData);
    setSharedFormData(updatedFormData); // ✅ Update shared state here

    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateRunMode = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (formData.scheduleReport === "yes") {
      if (!formData.selectedScheduleType) {
        newErrors.selectedScheduleType = "Schedule type is required";
      }
    } else {
      if (!formData.startDate) {
        newErrors.startDate = "Start date is required";
      }
      if (!formData.endDate) {
        newErrors.endDate = "End date is required";
      }
      if (
        formData.startDate &&
        formData.endDate &&
        formData.startDate > formData.endDate
      ) {
        newErrors.endDate = "End date must be after start date";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getScheduleFieldValue = () => {
    const scheduleType = formData.selectedScheduleType;
    const scheduleParams: oneTimeParams = {};

    switch (scheduleType) {
      case "weekly":
      case "biweekly":
        if (formData.weeklyDay || formData.biweeklyDay) {
          scheduleParams.weeklyDays =
            formData.weeklyDay || formData.biweeklyDay;
        }
        break;

      case "monthly":
        if (formData.monthly) {
          scheduleParams.monthlyDay = parseInt(formData.monthly);
        }
        break;

      case "quarterly":
        if (formData.quarterlyMonth) {
          scheduleParams.quarterlyStartMonth = parseInt(
            formData.quarterlyMonth
          );
        }
        if (formData.quarterlyDay) {
          scheduleParams.quarterlyStartDay = parseInt(formData.quarterlyDay);
        }
        break;

      case "yearly":
        if (formData.yearlyMonth) {
          scheduleParams.yearlyMonth = parseInt(formData.yearlyMonth);
        }
        if (formData.yearlyDay) {
          scheduleParams.yearlyDay = parseInt(formData.yearlyDay);
        }
        break;
    }

    return scheduleParams;
  };

  const shouldIncludeMatchByField = (
    sectionKey: string,
    fieldValue: string | number | undefined
  ): boolean => {
    return (
      Array.isArray(formData.selectedMatchBySections) &&
      formData.selectedMatchBySections.includes(sectionKey) &&
      fieldValue != null &&
      fieldValue !== ""
    );
  };

  const handleRunScheduledReport = async () => {
    if (!formData.reportName) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      let params: oneTimeParams = {
        reportName: formData.reportName,
        frequency: formData.selectedScheduleType,
        timezone: "America/Chicago",
      };

      const scheduleValue = getScheduleFieldValue();
      if (scheduleValue) {
        params = { ...params, ...scheduleValue };
      }

      if (formData.includeEmail === "yes" && formData.emailAddress) {
        params.emailAddress = formData.emailAddress;
      }

      const selectedColumnNames = getSelectedColumnNames();

      if (
        Array.isArray(selectedColumnNames) &&
        selectedColumnNames.length > 0
      ) {
        params.columns = selectedColumnNames.join(",");
        params.columns = decodeURIComponent(params.columns);
      }
      const sortByString = getSortByString();
      if (sortByString) {
        params.sortBy = sortByString; // e.g., "Amount:asc,quantity:desc"
      }
      if (formData.showEntireCardNumber !== false) {
        params.showFullCardNumber = true;
      }

      if (formData.showOnlyNegativeAmounts !== false) {
        params.showOnlyNegative = true;
      }

      if (formData.currency) {
        params.currency = formData.currency;
      }
      if (
        formData.selectedMatchBySections.includes("city") &&
        formData.cityExactMatch
      ) {
        params.cityExactMatch = true;
      }
      if (
        formData.selectedMatchBySections.includes("invoiceNumber") &&
        formData.invoiceExactMatch
      ) {
        params.invoiceExactMatch = true;
      }

      // Match By filters
      if (shouldIncludeMatchByField("cardNumber", formData.cardNumberList))
        params.cardNumber = formData.cardNumberList;
      if (shouldIncludeMatchByField("policy", formData.policyList))
        params.policy = formData.policyList;
      if (shouldIncludeMatchByField("cardHolder", formData.cardHolderList))
        params.cardholder = formData.cardHolderList;
      if (shouldIncludeMatchByField("driverId", formData.driverIdList))
        params.driverId = formData.driverIdList;
      if (shouldIncludeMatchByField("unit", formData.unitList))
        params.unit = formData.unitList;
      if (shouldIncludeMatchByField("subFleet", formData.subFleetList))
        params.subFleet = formData.subFleetList;
      if (shouldIncludeMatchByField("odometer", formData.odometerMin))
        params.odometerMin = formData.odometerMin;
      if (shouldIncludeMatchByField("odometer", formData.odometerMax))
        params.odometerMax = formData.odometerMax;
      if (shouldIncludeMatchByField("otherInfo", formData.otherInfoList))
        params.otherInfos = formData.otherInfoList;
      if (
        shouldIncludeMatchByField("purchaseItems", formData.purchaseItemsList)
      )
        params.purchaseItems = formData.purchaseItemsList;
      if (shouldIncludeMatchByField("city", formData.city))
        params.city = formData.city;
      if (
        shouldIncludeMatchByField("stateProvince", formData.stateProvinceList)
      )
        params.stateProvince = formData.stateProvinceList;
      if (shouldIncludeMatchByField("country", formData.countrySelection))
        params.country = formData.countrySelection;
      if (
        shouldIncludeMatchByField("invoiceNumber", formData.invoiceNumberList)
      )
        params.invoice = formData.invoiceNumberList;
      if (shouldIncludeMatchByField("funding", formData.fundingType))
        params.funding = formData.fundingType;
      if (shouldIncludeMatchByField("chain", formData.chainId))
        params.chain = formData.chainId;
      if (shouldIncludeMatchByField("location", formData.locationId))
        params.locationId = formData.locationId;
      if (shouldIncludeMatchByField("contract", formData.contract))
        params.contract = formData.contract;
      if (shouldIncludeMatchByField("arNumber", formData.arNumber))
        params.arNumber = formData.arNumber;

      await runScheduledReportMutation.mutateAsync(params);
      if (runReport?.lastReportS3Url) {
        const fileUrl = runReport.lastReportS3Url;
        toast.success("Report ready — downloading now!");
        const link = document.createElement("a");
        link.href = fileUrl;
        link.download = "scheduled-report.xlsx";
        link.click();
      }
      setSelectedColumns([]);
      handleClearForm();
      setEditingReport(null);
      setFormData(initialFormData);
      toast.success("Scheduled report created successfully!");
    } catch (error: unknown) {
      console.error("Error running report:", error);
      toast.error(getErrorMessage(error, "Failed to run report"));
    }
  };
  const handleSaveOneTimeReport = async () => {
    if (!validateRunMode()) {
      toast.error("Please fill in all required fields");
      return;
    }
    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);

    // 🧠 Calculate time difference in milliseconds
    const diffMs = end.getTime() - start.getTime();

    // 🧮 Convert to days (including partial days)
    const diffDays = diffMs / (1000 * 60 * 60 * 24);

    // 🚫 Restrict if more than 30 days
    if (diffDays > 29) {
      toast.error("Date range cannot exceed 30 days.");
      return;
    }
    const startISO = new Date(formData.startDate).toISOString();
    const endISO = new Date(formData.endDate).toISOString();

    try {
      const params: RunReportParams = {
        startDate: startISO,
        endDate: endISO,
      };

      const selectedColumnNames = getSelectedColumnNames();

      if (
        Array.isArray(selectedColumnNames) &&
        selectedColumnNames.length > 0
      ) {
        params.columns = selectedColumnNames.join(",");
        params.columns = decodeURIComponent(params.columns);
      }
      const sortByString = getSortByString();
      if (sortByString) {
        params.sortBy = sortByString; // e.g., "Amount:asc,quantity:desc"
      }
      if (formData.showEntireCardNumber !== false) {
        params.showFullCardNumber = true;
      }

      if (formData.showOnlyNegativeAmounts !== false) {
        params.showOnlyNegative = true;
      }

      if (formData.currency) {
        params.currency = formData.currency;
      }
      if (
        formData.selectedMatchBySections.includes("city") &&
        formData.cityExactMatch
      ) {
        params.cityExactMatch = true;
      }
      if (
        formData.selectedMatchBySections.includes("invoiceNumber") &&
        formData.invoiceExactMatch
      ) {
        params.invoiceExactMatch = true;
      }

      // Match By filters
      if (shouldIncludeMatchByField("cardNumber", formData.cardNumberList))
        params.cardNumber = formData.cardNumberList;
      if (shouldIncludeMatchByField("policy", formData.policyList))
        params.policy = formData.policyList;
      if (shouldIncludeMatchByField("cardHolder", formData.cardHolderList))
        params.cardholder = formData.cardHolderList;
      if (shouldIncludeMatchByField("driverId", formData.driverIdList))
        params.driverId = formData.driverIdList;
      if (shouldIncludeMatchByField("unit", formData.unitList))
        params.unit = formData.unitList;
      if (shouldIncludeMatchByField("subFleet", formData.subFleetList))
        params.subFleet = formData.subFleetList;
      if (shouldIncludeMatchByField("odometer", formData.odometerMin))
        params.odometerMin = formData.odometerMin;
      if (shouldIncludeMatchByField("odometer", formData.odometerMax))
        params.odometerMax = formData.odometerMax;
      if (shouldIncludeMatchByField("otherInfo", formData.otherInfoList))
        params.otherInfos = formData.otherInfoList;
      if (
        shouldIncludeMatchByField("purchaseItems", formData.purchaseItemsList)
      )
        params.purchaseItems = formData.purchaseItemsList;
      if (shouldIncludeMatchByField("city", formData.city))
        params.city = formData.city;
      if (
        shouldIncludeMatchByField("stateProvince", formData.stateProvinceList)
      )
        params.stateProvince = formData.stateProvinceList;
      if (shouldIncludeMatchByField("country", formData.countrySelection))
        params.country = formData.countrySelection;
      if (
        shouldIncludeMatchByField("invoiceNumber", formData.invoiceNumberList)
      )
        params.invoice = formData.invoiceNumberList;
      if (shouldIncludeMatchByField("funding", formData.fundingType))
        params.funding = formData.fundingType;
      if (shouldIncludeMatchByField("chain", formData.chainId))
        params.chain = formData.chainId;
      if (shouldIncludeMatchByField("location", formData.locationId))
        params.locationId = formData.locationId;
      if (shouldIncludeMatchByField("contract", formData.contract))
        params.contract = formData.contract;
      if (shouldIncludeMatchByField("arNumber", formData.arNumber))
        params.arNumber = formData.arNumber;
      params.saveReport = true;
      if (!params.columns) {
        delete params.columns;
      }

      await runReportMutation.mutateAsync(params);
      // const responseText = await responseBlob.text();
      // const jsonData = JSON.parse(responseText);

      // createExcelFile(jsonData);
      if (runReport?.lastReportS3Url) {
        const fileUrl = runReport.lastReportS3Url;
        toast.success("Report ready — downloading now!");
        const link = document.createElement("a");
        link.href = fileUrl;
        link.download = "scheduled-report.xlsx";
        link.click();
      }
      setSelectedColumns([]);
      handleClearForm();
      setEditingReport(null);
      setFormData(initialFormData);
      toast.success("Report generated successfully!");
    } catch (error: unknown) {
      console.error("Error running report:", error);
      toast.error(getErrorMessage(error, "Failed to run report"));
    }
  };
  const handleRunOneTimeReport = async () => {
    if (!validateRunMode()) {
      toast.error("Please fill in all required fields");
      return;
    }
    const start = new Date(formData.startDate);
    const end = new Date(formData.endDate);

    // 🧠 Calculate time difference in milliseconds
    const diffMs = end.getTime() - start.getTime();

    // 🧮 Convert to days (including partial days)
    const diffDays = diffMs / (1000 * 60 * 60 * 24);

    // 🚫 Restrict if more than 30 days
    if (diffDays > 29) {
      toast.error("Date range cannot exceed 30 days.");
      return;
    }
    const startISO = new Date(formData.startDate).toISOString();
    const endISO = new Date(formData.endDate).toISOString();

    try {
      const params: RunReportParams = {
        startDate: startISO,
        endDate: endISO,
      };

      const selectedColumnNames = getSelectedColumnNames();

      if (
        Array.isArray(selectedColumnNames) &&
        selectedColumnNames.length > 0
      ) {
        params.columns = selectedColumnNames.join(",");
        params.columns = decodeURIComponent(params.columns);
      }
      const sortByString = getSortByString();
      if (sortByString) {
        params.sortBy = sortByString; // e.g., "Amount:asc,quantity:desc"
      }
      if (formData.showEntireCardNumber !== false) {
        params.showFullCardNumber = true;
      }

      if (formData.showOnlyNegativeAmounts !== false) {
        params.showOnlyNegative = true;
      }

      if (formData.currency) {
        params.currency = formData.currency;
      }
      if (
        formData.selectedMatchBySections.includes("city") &&
        formData.cityExactMatch
      ) {
        params.cityExactMatch = true;
      }
      if (
        formData.selectedMatchBySections.includes("invoiceNumber") &&
        formData.invoiceExactMatch
      ) {
        params.invoiceExactMatch = true;
      }

      // Match By filters
      if (shouldIncludeMatchByField("cardNumber", formData.cardNumberList))
        params.cardNumber = formData.cardNumberList;
      if (shouldIncludeMatchByField("policy", formData.policyList))
        params.policy = formData.policyList;
      if (shouldIncludeMatchByField("cardHolder", formData.cardHolderList))
        params.cardholder = formData.cardHolderList;
      if (shouldIncludeMatchByField("driverId", formData.driverIdList))
        params.driverId = formData.driverIdList;
      if (shouldIncludeMatchByField("unit", formData.unitList))
        params.unit = formData.unitList;
      if (shouldIncludeMatchByField("subFleet", formData.subFleetList))
        params.subFleet = formData.subFleetList;
      if (shouldIncludeMatchByField("odometer", formData.odometerMin))
        params.odometerMin = formData.odometerMin;
      if (shouldIncludeMatchByField("odometer", formData.odometerMax))
        params.odometerMax = formData.odometerMax;
      if (shouldIncludeMatchByField("otherInfo", formData.otherInfoList))
        params.otherInfos = formData.otherInfoList;
      if (
        shouldIncludeMatchByField("purchaseItems", formData.purchaseItemsList)
      )
        params.purchaseItems = formData.purchaseItemsList;
      if (shouldIncludeMatchByField("city", formData.city))
        params.city = formData.city;
      if (
        shouldIncludeMatchByField("stateProvince", formData.stateProvinceList)
      )
        params.stateProvince = formData.stateProvinceList;
      if (shouldIncludeMatchByField("country", formData.countrySelection))
        params.country = formData.countrySelection;
      if (
        shouldIncludeMatchByField("invoiceNumber", formData.invoiceNumberList)
      )
        params.invoice = formData.invoiceNumberList;
      if (shouldIncludeMatchByField("funding", formData.fundingType))
        params.funding = formData.fundingType;
      if (shouldIncludeMatchByField("chain", formData.chainId))
        params.chain = formData.chainId;
      if (shouldIncludeMatchByField("location", formData.locationId))
        params.locationId = formData.locationId;
      if (shouldIncludeMatchByField("contract", formData.contract))
        params.contract = formData.contract;
      if (shouldIncludeMatchByField("arNumber", formData.arNumber))
        params.arNumber = formData.arNumber;

      if (!params.columns) {
        delete params.columns;
      }

      const responseBlob = await runReportMutation.mutateAsync(params);
      const responseText = await responseBlob.text();
      const jsonData = JSON.parse(responseText);

      createExcelFile(jsonData);
      if (runReport?.lastReportS3Url) {
        const fileUrl = runReport.lastReportS3Url;
        toast.success("Report ready — downloading now!");
        const link = document.createElement("a");
        link.href = fileUrl;
        link.download = "scheduled-report.xlsx";
        link.click();
      }
      setSelectedColumns([]);
      handleClearForm();
      setEditingReport(null);
      setFormData(initialFormData);
      toast.success("Report generated successfully!");
    } catch (error: unknown) {
      console.error("Error running report:", error);
      toast.error(getErrorMessage(error, "Failed to run report"));
    }
  };

  const buildFiltersObject = (formData: FormData) => {
    const filters: EditScheduledReportParams["filters"] = {};

    // Display features
    if (formData.showEntireCardNumber) {
      filters.showFullCardNumber = true;
    }
    if (formData.showOnlyNegativeAmounts) {
      filters.showOnlyNegative = true;
    }
    if (formData.currency) {
      filters.currency = formData.currency;
    }

    // Match by sections
    if (
      formData.selectedMatchBySections.includes("policy") &&
      formData.policyList
    ) {
      filters.policy = formData.policyList;
    }
    if (
      formData.selectedMatchBySections.includes("cardNumber") &&
      formData.cardNumberList
    ) {
      filters.cardNumber = formData.cardNumberList;
    }
    if (
      formData.selectedMatchBySections.includes("cardHolder") &&
      formData.cardHolderList
    ) {
      filters.cardholder = formData.cardHolderList;
    }
    if (
      formData.selectedMatchBySections.includes("driverId") &&
      formData.driverIdList
    ) {
      filters.driverId = formData.driverIdList;
    }
    if (
      formData.selectedMatchBySections.includes("unit") &&
      formData.unitList
    ) {
      filters.unit = formData.unitList;
    }
    if (
      formData.selectedMatchBySections.includes("subFleet") &&
      formData.subFleetList
    ) {
      filters.subFleet = formData.subFleetList;
    }
    if (formData.selectedMatchBySections.includes("odometer")) {
      if (formData.odometerMin) {
        filters.odometerMin = parseInt(formData.odometerMin.toString(), 10);
      }
      if (formData.odometerMax) {
        filters.odometerMax = parseInt(formData.odometerMax.toString(), 10);
      }
    }
    if (
      formData.selectedMatchBySections.includes("otherInfo") &&
      formData.otherInfoList
    ) {
      filters.otherInfos = formData.otherInfoList;
    }
    if (
      formData.selectedMatchBySections.includes("purchaseItems") &&
      formData.purchaseItemsList
    ) {
      filters.purchaseItems = formData.purchaseItemsList;
    }
    if (
      formData.selectedMatchBySections.includes("location") &&
      formData.locationId
    ) {
      filters.locationId = formData.locationId;
    }
    if (
      formData.selectedMatchBySections.includes("chain") &&
      formData.chainId
    ) {
      filters.chain = formData.chainId;
    }
    if (formData.selectedMatchBySections.includes("city") && formData.city) {
      filters.city = formData.city;
      filters.cityExactMatch = formData.cityExactMatch || false;
    }
    if (
      formData.selectedMatchBySections.includes("stateProvince") &&
      formData.stateProvinceList
    ) {
      filters.stateProvince = formData.stateProvinceList;
    }
    if (
      formData.selectedMatchBySections.includes("country") &&
      formData.countrySelection
    ) {
      filters.country = formData.countrySelection;
    }
    if (
      formData.selectedMatchBySections.includes("contract") &&
      formData.contract
    ) {
      filters.contract = formData.contract;
    }
    if (
      formData.selectedMatchBySections.includes("invoiceNumber") &&
      formData.invoiceNumberList
    ) {
      filters.invoice = formData.invoiceNumberList;
      filters.invoiceExactMatch = formData.invoiceExactMatch || false;
    }
    if (
      formData.selectedMatchBySections.includes("arNumber") &&
      formData.arNumber
    ) {
      filters.arNumber = formData.arNumber;
    }
    if (
      formData.selectedMatchBySections.includes("funding") &&
      formData.fundingType
    ) {
      filters.funding = formData.fundingType;
    }

    return Object.keys(filters).length > 0 ? filters : undefined;
  };

  const handleRunReport = async () => {
    if (formData.scheduleReport === "yes") {
      await handleRunScheduledReport();
    } else {
      await handleRunOneTimeReport();
    }
  };

  const handleSaveEditedReport = async () => {
    if (!user || !editingReport) {
      toast.error("No user or report found");
      return;
    }

    try {
      // const report = editingReport as EditingScheduledReport;

      // Prepare update payload matching the API structure
      // const updatePayload = {
      //   reportId: report.id,
      //   reportName: formData.reportName,
      //   scheduleEnabled: formData.scheduleReport === "yes",
      //   frequency: formData.selectedScheduleType,
      //   emailAddress:
      //     formData.includeEmail === "yes" ? formData.emailAddress : null,

      //   // Schedule fields
      //   weeklyDays:
      //     formData.weeklyDay || formData.biweeklyDay
      //       ? [formData.weeklyDay || formData.biweeklyDay]
      //       : null,
      //   monthlyDay: formData.monthly ? parseInt(formData.monthly) : null,
      //   quarterlyStartMonth: formData.quarterlyMonth
      //     ? parseInt(formData.quarterlyMonth)
      //     : null,
      //   quarterlyStartDay: formData.quarterlyDay
      //     ? parseInt(formData.quarterlyDay)
      //     : null,
      //   yearlyMonth: formData.yearlyMonth
      //     ? parseInt(formData.yearlyMonth)
      //     : null,
      //   yearlyDay: formData.yearlyDay ? parseInt(formData.yearlyDay) : null,

      //   // Filters
      //   filters: {
      //     showFullCardNumber: formData.showEntireCardNumber,
      //     showOnlyNegative: formData.showOnlyNegativeAmounts,
      //     currency: formData.currency || undefined,
      //     cityExactMatch: formData.cityExactMatch,
      //     invoiceExactMatch: formData.invoiceExactMatch,

      //     // Match by fields - only include if section is selected and has value
      //     ...(shouldIncludeMatchByField(
      //       "cardNumber",
      //       formData.cardNumberList
      //     ) && {
      //       cardNumber: formData.cardNumberList,
      //     }),
      //     ...(shouldIncludeMatchByField("policy", formData.policyList) && {
      //       policy: formData.policyList,
      //     }),
      //     ...(shouldIncludeMatchByField(
      //       "cardHolder",
      //       formData.cardHolderList
      //     ) && {
      //       cardholder: formData.cardHolderList,
      //     }),
      //     ...(shouldIncludeMatchByField("driverId", formData.driverIdList) && {
      //       driverId: formData.driverIdList,
      //     }),
      //     ...(shouldIncludeMatchByField("unit", formData.unitList) && {
      //       unit: formData.unitList,
      //     }),
      //     ...(shouldIncludeMatchByField("subFleet", formData.subFleetList) && {
      //       subFleet: formData.subFleetList,
      //     }),
      //     ...(shouldIncludeMatchByField("odometer", formData.odometerMin) && {
      //       odometerMin: parseInt(formData.odometerMin || "0"),
      //     }),
      //     ...(shouldIncludeMatchByField("odometer", formData.odometerMax) && {
      //       odometerMax: parseInt(formData.odometerMax || "0"),
      //     }),
      //     ...(shouldIncludeMatchByField(
      //       "otherInfo",
      //       formData.otherInfoList
      //     ) && {
      //       otherInfos: formData.otherInfoList,
      //     }),
      //     ...(shouldIncludeMatchByField(
      //       "purchaseItems",
      //       formData.purchaseItemsList
      //     ) && {
      //       purchaseItems: formData.purchaseItemsList,
      //     }),
      //     ...(shouldIncludeMatchByField("city", formData.city) && {
      //       city: formData.city,
      //     }),
      //     ...(shouldIncludeMatchByField(
      //       "stateProvince",
      //       formData.stateProvinceList
      //     ) && {
      //       stateProvince: formData.stateProvinceList,
      //     }),
      //     ...(shouldIncludeMatchByField(
      //       "country",
      //       formData.countrySelection
      //     ) && {
      //       country: formData.countrySelection,
      //     }),
      //     ...(shouldIncludeMatchByField(
      //       "invoiceNumber",
      //       formData.invoiceNumberList
      //     ) && {
      //       invoice: formData.invoiceNumberList,
      //     }),
      //     ...(shouldIncludeMatchByField("funding", formData.fundingType) && {
      //       funding: formData.fundingType,
      //     }),
      //     ...(shouldIncludeMatchByField("chain", formData.chainId) && {
      //       chain: formData.chainId,
      //     }),
      //     ...(shouldIncludeMatchByField("location", formData.locationId) && {
      //       locationId: formData.locationId,
      //     }),
      //     ...(shouldIncludeMatchByField("contract", formData.contract) && {
      //       contract: formData.contract,
      //     }),
      //     ...(shouldIncludeMatchByField("arNumber", formData.arNumber) && {
      //       arNumber: formData.arNumber,
      //     }),
      //   },

      //   // Columns
      //   columns: getSelectedColumnNames(),
      // };

      // TODO: Call your update API here
      // await updateScheduledReportMutation.mutateAsync(updatePayload);

      toast.success("Report updated successfully!");
      clearEditingReport();
      setFormData(initialFormData);
      setIsEditMode(false);
    } catch (error: unknown) {
      console.error("Error updating report:", error);
      toast.error(getErrorMessage(error, "Failed to update report"));
    }
  };
  const buildScheduleParams = (
    frequency: string,
    formData: FormData
  ): ScheduleParams => {
    const params: ScheduleParams = {};

    switch (frequency) {
      case "weekly":
        if (formData.weeklyDay) {
          params.weeklyDays = [formData.weeklyDay]; // ✅ wrap as array
        }
        break;

      case "biweekly":
        if (formData.biweeklyDay) {
          params.weeklyDays = [formData.biweeklyDay]; // ✅ wrap as array
        }

        break;
      case "monthly":
        if (formData.monthly) {
          params.monthlyDay = parseInt(formData.monthly, 10);
        }
        break;
      case "quarterly":
        if (formData.quarterlyMonth) {
          params.quarterlyStartMonth = parseInt(formData.quarterlyMonth, 10);
        }
        if (formData.quarterlyDay) {
          params.quarterlyStartDay = parseInt(formData.quarterlyDay, 10);
        }
        break;
      case "yearly":
        if (formData.yearlyMonth) {
          params.yearlyMonth = parseInt(formData.yearlyMonth, 10);
        }
        if (formData.yearlyDay) {
          params.yearlyDay = parseInt(formData.yearlyDay, 10);
        }
        break;
    }

    return params;
  };

  useEffect(() => {
    registerRunHandler(handleRunReport);
  }, [formData]);

  const onSubmit = useCallback(() => {
    if (!user) {
      toast.error("No user found. Please log in.");
      return;
    }

    handleRunReport();
  }, [formData, user, isRunning]);

  const onEditSubmit = useCallback(async () => {
    if (!user) {
      toast.error("No user found. Please log in.");
      return;
    }
    if (!editingReport && !runReport) {
      if (formData.scheduleReport === "yes") {
        console.log("handleRunScheduledReport");
        return await handleRunScheduledReport();
      } else {
        console.log("handleRunScheduledReport22");
        return await handleSaveOneTimeReport();
      }
    }

    // if (!editingReport) {
    //   toast.error("No report selected for editing.");
    //   return;
    // }

    // ✅ NEW: Validate one-time report dates
    if (formData.scheduleReport === "no") {
      if (!formData.startDate || !formData.endDate) {
        toast.error(
          "Start date and end date are required for one-time reports."
        );
        return;
      }
      if (formData.startDate > formData.endDate) {
        toast.error("End date must be after start date.");
        return;
      }
    }

    try {
      const selectedColumnNames = getSelectedColumnNames();

      // ✅ NEW: Handle one-time reports differently
      if (formData.scheduleReport === "no") {
        // For one-time reports, send null frequency and include dates
        const editPayload: EditScheduledReportParams = {
          scheduleId: editingReport ? editingReport.id : "",
          reportName: formData.reportName,
          frequency: "daily", // ✅ Send null for one-time reports
          timezone: editingReport
            ? (editingReport.timezone ?? "America/New_York")
            : "",
          columns: selectedColumnNames || [],
          startDate: formData.startDate, // ✅ Include start date
          endDate: formData.endDate, // ✅ Include end date
          scheduleEnabled: false, // ✅ Disable scheduling
          ...(buildFiltersObject(formData) && {
            filters: buildFiltersObject(formData),
          }),
        };

        await editScheduledReportMutation.mutateAsync(editPayload);
      } else {
        // For scheduled reports, use the existing logic
        const scheduleParams = buildScheduleParams(
          formData.selectedScheduleType,
          formData
        );

        const filters = buildFiltersObject(formData);

        const editPayload: EditScheduledReportParams = {
          scheduleId: editingReport ? editingReport.id : "",
          reportName: formData.reportName,
          frequency: formData.selectedScheduleType || "daily",
          timezone: editingReport
            ? (editingReport.timezone ?? "America/New_York")
            : "",
          columns: selectedColumnNames || [],
          scheduleEnabled: true, // ✅ Enable scheduling
          ...scheduleParams,
          ...(filters && { filters }),
          ...(formData.includeEmail === "yes" &&
            formData.emailAddress && {
              emailAddress: formData.emailAddress,
            }),
        };

        await editScheduledReportMutation.mutateAsync(editPayload);
      }

      setSelectedColumns([]);
      handleClearForm();
      clearEditingReport();
      setFormData(initialFormData);
      setSharedFormData(initialFormData);
      setEditingReport(null);
      toast.success("Report updated successfully!");

      onTabChange?.("saved-reports");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update report"));
      console.error("Edit report error:", error);
    }
  }, [
    user,
    editingReport,
    formData,
    getSelectedColumnNames,
    buildScheduleParams,
    buildFiltersObject,
    editScheduledReportMutation,
    clearEditingReport,
    onTabChange,
  ]);
  useEffect(() => {
    reportSaveHandler(onEditSubmit);
  }, [formData]);
  // 2️⃣ Register only once per handler change

  // useEffect(() => {
  //   if (editingReport) {
  //     reportSaveHandler(onEditSubmit);
  //   }
  // }, [reportSaveHandler, onEditSubmit]);

  const handleClearForm = () => {
    setFormData(initialFormData);
    setErrors({});
    setSelectedColumns([]);
    clearEditingReport();
    setRunReport(null);
    setIsEditMode(false);
    setIsRunning(false);
  };

  const MockInput: React.FC<MockInputProps> = ({
    label,
    type,
    value,
    onChange,
    error,
    required,
    options,
    placeholder,
  }) => (
    <div className="mb-4">
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {type === "select" ? (
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      )}
      {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );

  const InputComponent = DynamicInput || MockInput;

  const filteredTransactionFields =
    formData.scheduleReport === "yes"
      ? transactionReportFields.filter(
          (field) => field.name !== "startDate" && field.name !== "endDate"
        )
      : transactionReportFields.filter(
          (field) =>
            field.name === "startDate" ||
            field.name === "endDate" ||
            field.name === "reportName"
        );

  const isLoading =
    runReportMutation.isPending || runScheduledReportMutation.isPending;

  // Render Edit Mode View
  if (isEditMode && editingReport) {
    const report = editingReport as EditingScheduledReport;

    return (
      <div className="p-6 overflow-y-auto">
        <div className="max-w-[90%] flex flex-col mx-auto border rounded-2xl overflow-y-auto bg-[#E6EEF54D]">
          <div className="flex items-center justify-between bg-[#DEEDFC] py-4 px-6">
            <h2 className="text-base font-inter font-medium text-gray-900">
              Edit Transaction Report
            </h2>
            <div className="flex gap-3">
              <button
                onClick={handleClearForm}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEditedReport}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-blue-600 rounded-md hover:bg-blue-700 transition-colors"
              >
                Save Changes
              </button>
            </div>
          </div>

          <div className="p-8 space-y-6">
            {/* Report Metadata Display */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-2">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-700">Status:</span>
                  <span
                    className={`ml-2 px-2 py-1 rounded text-xs font-medium ${
                      report.status === "active"
                        ? "bg-green-100 text-green-800"
                        : report.status === "paused"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {report.status.toUpperCase()}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Run Count:</span>
                  <span className="ml-2 text-gray-900">{report.runCount}</span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Last Run:</span>
                  <span className="ml-2 text-gray-900">
                    {report.lastRunAt
                      ? new Date(report.lastRunAt).toLocaleString()
                      : "Never"}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-gray-700">Next Run:</span>
                  <span className="ml-2 text-gray-900">
                    {report.nextRunAt
                      ? new Date(report.nextRunAt).toLocaleString()
                      : "Not scheduled"}
                  </span>
                </div>
                {report.lastReportS3Url && (
                  <div className="col-span-2">
                    <span className="font-medium text-gray-700">
                      Last Report:
                    </span>
                    <a
                      href={report.lastReportS3Url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 text-blue-600 hover:text-blue-800 underline"
                    >
                      Download
                    </a>
                  </div>
                )}
              </div>
            </div>

            {/* Editable Form Fields */}
            <ReportTypeSection
              formData={formData}
              errors={errors}
              handleInputChange={handleInputChange}
              setFormData={setFormData}
              InputComponent={InputComponent}
            />

            <div className="space-y-6">
              {filteredTransactionFields
                .reduce<FieldConfig[][]>((rows, field, index) => {
                  const rowIndex = Math.floor(index / 2);
                  if (!rows[rowIndex]) rows[rowIndex] = [];
                  rows[rowIndex].push(field);
                  return rows;
                }, [])
                .map((row, rowIndex) => (
                  <div key={rowIndex} className="flex gap-6">
                    {row.map((field) => (
                      <div key={field.name} className="flex-1">
                        <InputComponent
                          name={field.name}
                          label={field.label}
                          type={field.type}
                          value={
                            typeof formData[field.name] === "string"
                              ? (formData[field.name] as string)
                              : Array.isArray(formData[field.name])
                                ? (formData[field.name] as string[]).join(",")
                                : ""
                          }
                          onChange={(e: string) =>
                            handleInputChange(field.name, e)
                          }
                          error={errors[field.name]}
                          required={field.required}
                          options={field.options}
                        />
                      </div>
                    ))}
                    {row.length < 2 && <div className="flex-1" />}
                  </div>
                ))}
            </div>

            <div className="space-y-4">
              <DisplayFeaturesSection
                formData={formData}
                handleInputChange={handleInputChange}
                setFormData={setFormData}
                InputComponent={InputComponent}
              />

              <MatchBySection
                formData={formData}
                setFormData={setFormData}
                handleInputChange={handleInputChange}
                InputComponent={InputComponent}
                policyOptions={policyOptions}
                cardNumberOptions={cardNumberOptions}
              />
            </div>

            {/* Selected Columns Display */}
            {report.columns && report.columns.length > 0 && (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-700 mb-2">
                  Selected Columns ({report.columns.length}):
                </h3>
                <div className="flex flex-wrap gap-2">
                  {report.columns.map((col, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 bg-white border border-gray-300 rounded-full text-xs text-gray-700"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Original Render (Run Mode or Normal Mode)
  return (
    <div className="p-6 overflow-y-auto">
      <div className="max-w-[90%] flex flex-col mx-auto border rounded-2xl overflow-y-auto bg-[#E6EEF54D]">
        <div className="flex items-center justify-between bg-[#DEEDFC] py-4 px-6">
          <h2 className="text-base font-inter font-medium text-gray-900">
            Run Transaction Report
          </h2>
          <div className="flex gap-3">
            <button
              onClick={handleClearForm}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>

        <div className="p-8 space-y-6">
          {runReport ? (
            <div className="space-y-6">
              <InputComponent
                name="reportName"
                label="Report Name"
                type="text"
                value={formData.reportName}
                onChange={(e: string) => handleInputChange("reportName", e)}
                error={errors.reportName}
                required
              />

              {formData.scheduleReport === "no" && (
                <div className="flex gap-6">
                  <div className="flex-1">
                    <InputComponent
                      name="startDate"
                      label="Start Date"
                      type="date"
                      value={formData.startDate}
                      onChange={(e: string) =>
                        handleInputChange("startDate", e)
                      }
                      error={errors.startDate}
                      required
                    />
                  </div>
                  <div className="flex-1">
                    <InputComponent
                      name="endDate"
                      label="End Date"
                      type="date"
                      value={formData.endDate}
                      onChange={(e: string) => handleInputChange("endDate", e)}
                      error={errors.endDate}
                      required
                    />
                  </div>
                </div>
              )}

              <button
                className="bg-green-500 p-2 text-white rounded hover:bg-green-600 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                onClick={onSubmit}
                disabled={isLoading}
              >
                {isLoading
                  ? "Running..."
                  : formData.scheduleReport === "yes"
                    ? "Create Scheduled Report"
                    : "Run Report"}
              </button>
            </div>
          ) : (
            <>
              <ReportTypeSection
                formData={formData}
                errors={errors}
                handleInputChange={handleInputChange}
                setFormData={setFormData}
                InputComponent={InputComponent}
              />

              <div className="space-y-6">
                {filteredTransactionFields
                  .reduce<FieldConfig[][]>((rows, field, index) => {
                    const rowIndex = Math.floor(index / 2);
                    if (!rows[rowIndex]) rows[rowIndex] = [];
                    rows[rowIndex].push(field);
                    return rows;
                  }, [])
                  .map((row, rowIndex) => (
                    <div key={rowIndex} className="flex gap-6">
                      {row.map((field) => (
                        <div key={field.name} className="flex-1">
                          <InputComponent
                            name={field.name}
                            label={field.label}
                            type={field.type}
                            value={
                              typeof formData[field.name] === "string"
                                ? (formData[field.name] as string)
                                : Array.isArray(formData[field.name])
                                  ? (formData[field.name] as string[]).join(",")
                                  : ""
                            }
                            onChange={(e: string) =>
                              handleInputChange(field.name, e)
                            }
                            error={errors[field.name]}
                            required={field.required}
                            options={field.options}
                          />
                        </div>
                      ))}
                      {row.length < 2 && <div className="flex-1" />}
                    </div>
                  ))}
              </div>

              <div className="space-y-4">
                <DisplayFeaturesSection
                  formData={formData}
                  handleInputChange={handleInputChange}
                  setFormData={setFormData}
                  InputComponent={InputComponent}
                />

                <MatchBySection
                  formData={formData}
                  setFormData={setFormData}
                  handleInputChange={handleInputChange}
                  InputComponent={InputComponent}
                  policyOptions={policyOptions}
                  cardNumberOptions={cardNumberOptions}
                  cardHolderOptions={cardHolderOptions}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default TransactionReportTab;
