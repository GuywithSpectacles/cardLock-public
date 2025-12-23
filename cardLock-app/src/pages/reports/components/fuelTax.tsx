import React, { useState } from "react";
import DynamicButton from "../../../components/ui/DynamicTable/DynamicButton";
import { Play } from "lucide-react";
import DynamicInput from "../../../components/ui/DynamicInput";
import * as XLSX from "xlsx";
import {
  CONTRACTS_OPTIONS,
  CURRENCY_OPTIONS,
  FORM_SECTIONS,
  PRODUCT_TYPE_OPTIONS,
  SCHEDULE_JOB_OPTIONS,
  STATE_OPTIONS,
  VIEW_FORMAT_OPTIONS,
  type FieldConfig,
  type FormErrors,
  type FuelTaxFormData,
} from "../../../constants/fuelTaxReport";
import RadioButton from "../../../components/ui/RadioButton";
import {
  isImmediateReport,
  isScheduledReport,
  useFuelTaxReport,
  type ByState,
  type FuelTaxReportParams,
  type ImmediateReportData,
  type Transaction,
  type TransactionRow,
} from "../../../api/users";
import toast from "react-hot-toast";

const FuelTax: React.FC = () => {
  const [formData, setFormData] = useState<FuelTaxFormData>({
    reportType: "scheduled",
    startDate: "2025-07-02",
    endDate: "2025-07-02",
    productType: PRODUCT_TYPE_OPTIONS[0].value,
    currency: CURRENCY_OPTIONS[0].value,
    contracts: CONTRACTS_OPTIONS[0].value,
    viewFormat: VIEW_FORMAT_OPTIONS[0].value,
    state: STATE_OPTIONS[0].value,
    includeState: false,
    frequency: "",
    dailyTime: "",
    weeklyDays: "",
    biweeklyDay: "",
    reportName: "",
    monthly: "",
    quarterlyMonth: "",
    quarterlyDay: "",
    yearlyMonth: "",
    yearlyDay: "",
    includeEmail: "no",
    emailAddress: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const { mutate: runFuelTaxReport, isPending } = useFuelTaxReport();

  const handleChange = (name: string, value: string | boolean): void => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      const newErrors = { ...errors };
      delete newErrors[name];
      setErrors(newErrors);
    }
  };

  const handleInputChange = (
    name: string,
    value: string | boolean | { target: { value: string } }
  ) => {
    const newValue =
      typeof value === "object" && value !== null && "target" in value
        ? value.target.value
        : value;
    setFormData((prev) => ({
      ...prev,
      [name]: newValue,
    }));

    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (formData.reportType === "immediate") {
      if (!formData.startDate) newErrors.startDate = "Start Date is required";
      if (!formData.endDate) newErrors.endDate = "End Date is required";
      if (!formData.reportName)
        newErrors.reportName = "Report Name is required";
      if (formData.startDate && formData.endDate) {
        const start = new Date(formData.startDate);
        const end = new Date(formData.endDate);

        // Calculate difference in milliseconds
        const diffMs = end.getTime() - start.getTime();

        // Convert milliseconds to days (including fractional)
        const diffDays = diffMs / (1000 * 60 * 60 * 24);

        if (diffDays > 29) {
          newErrors.endDate = "The date range cannot exceed 29 days.";
        } else if (diffDays < 0) {
          newErrors.endDate = "End Date cannot be before Start Date.";
        }
      }
    }

    if (formData.reportType === "scheduled") {
      if (!formData.reportName)
        newErrors.reportName = "Report Name is required";
      if (!formData.frequency) {
        newErrors.frequency = "Please select a schedule type";
      } else {
        const selectedOption = SCHEDULE_JOB_OPTIONS.find(
          (opt) => opt.value === formData.frequency
        );
        if (selectedOption) {
          selectedOption.fields.forEach((field) => {
            const fieldValue = formData[field.name as keyof typeof formData];
            if (!fieldValue || fieldValue === "") {
              newErrors[field.name] = `${field.label} is required`;
            }
          });
        }
      }
    }

    if (!formData.productType)
      newErrors.productType = "Product Type is required";
    if (!formData.contracts) newErrors.contracts = "Contracts is required";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getFieldValue = (fieldName: string): string => {
    const value = formData[fieldName as keyof FuelTaxFormData];
    if (Array.isArray(value)) return value.join(",");
    if (typeof value === "boolean") return String(value);
    return value ?? "";
  };

  // Function to generate Excel from API response
  const generateExcelFromResponse = (responseData: ImmediateReportData) => {
    try {
      // Create a new workbook
      const wb = XLSX.utils.book_new();

      // Prepare header information
      const headerData = [
        ["Fuel Tax Report"],
        [],
        [
          "Carrier Name:",
          responseData.carrierName || "",
          "",
          "End Date:",
          responseData.endDate
            ? new Date(responseData.endDate).toLocaleDateString()
            : "",
        ],
        [
          "Start Date:",
          responseData.startDate
            ? new Date(responseData.startDate).toLocaleDateString()
            : "",
          "",
          "Contract Id:",
          responseData.contractId || "",
        ],
        [
          "Fuel Type:",
          responseData.fuelType || "",
          "",
          "Currency:",
          responseData.currency || "",
        ],
        [
          "Carrier ID:",
          responseData.carrierId || "",
          "",
          "State:",
          responseData.state || "",
        ],
        ["Total Records:", responseData.totalRecords || 0],
        [],
        [
          "Unit",
          "Location Name",
          "City",
          "State/Province",
          "Invoice",
          "Post Date",
          "Tran Date",
          "PPU",
          "Volume",
          "Amount",
          "State Tax",
          "Federal Tax",
        ],
      ];

      // Add transaction data
      const transactionData: (TransactionRow | string[])[] = [];

      if (responseData.byState && Array.isArray(responseData.byState)) {
        responseData.byState.forEach((stateData: ByState) => {
          if (stateData.transactions && Array.isArray(stateData.transactions)) {
            stateData.transactions.forEach((transaction: Transaction) => {
              transactionData.push([
                transaction.unit || "",
                transaction.locationName || "",
                transaction.city || "",
                transaction.state || "",
                transaction.invoice || "",
                transaction.postDate || "",
                transaction.tranDate || "",
                transaction.ppu ? Number(transaction.ppu).toFixed(4) : "0.0000",
                transaction.volume
                  ? Number(transaction.volume).toFixed(2)
                  : "0.00",
                transaction.amount
                  ? Number(transaction.amount).toFixed(2)
                  : "0.00",
                transaction.stateTax
                  ? Number(transaction.stateTax).toFixed(2)
                  : "0.00",
                transaction.federalTax
                  ? Number(transaction.federalTax).toFixed(2)
                  : "0.00",
              ]);
            });

            // Add totals row for this state
            if (stateData.totals) {
              transactionData.push([
                "",
                "",
                "",
                "",
                "",
                "",
                "Totals:",
                "",
                stateData.totals.volume
                  ? Number(stateData.totals.volume).toFixed(2)
                  : "0.00",
                stateData.totals.amount
                  ? Number(stateData.totals.amount).toFixed(2)
                  : "0.00",
                stateData.totals.stateTax
                  ? Number(stateData.totals.stateTax).toFixed(2)
                  : "0.00",
                stateData.totals.federalTax
                  ? Number(stateData.totals.federalTax).toFixed(2)
                  : "0.00",
              ]);
            }
          }
        });
      }

      // Add grand totals
      if (responseData.grandTotals) {
        transactionData.push([]);
        transactionData.push([
          "",
          "",
          "",
          "",
          "",
          "",
          "Grand Totals:",
          "",
          responseData.grandTotals.volume
            ? Number(responseData.grandTotals.volume).toFixed(2)
            : "0.00",
          responseData.grandTotals.amount
            ? Number(responseData.grandTotals.amount).toFixed(2)
            : "0.00",
          responseData.grandTotals.stateTax
            ? Number(responseData.grandTotals.stateTax).toFixed(2)
            : "0.00",
          responseData.grandTotals.federalTax
            ? Number(responseData.grandTotals.federalTax).toFixed(2)
            : "0.00",
        ]);
      }

      // Combine all data
      const wsData = [...headerData, ...transactionData];

      // Create worksheet
      const ws = XLSX.utils.aoa_to_sheet(wsData);

      // Set column widths
      ws["!cols"] = [
        { wch: 10 }, // Unit
        { wch: 20 }, // Location Name
        { wch: 15 }, // City
        { wch: 15 }, // State/Province
        { wch: 12 }, // Invoice
        { wch: 12 }, // Post Date
        { wch: 12 }, // Tran Date
        { wch: 12 }, // PPU
        { wch: 10 }, // Volume
        { wch: 10 }, // Amount
        { wch: 12 }, // State Tax
        { wch: 12 }, // Federal Tax
      ];

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(wb, ws, "Fuel Tax Report");

      // Generate filename
      const fileName = `Fuel_Tax_Report_${responseData.carrierId || "Report"}_${new Date().toISOString().split("T")[0]}.xlsx`;

      // Generate Excel file and trigger download
      XLSX.writeFile(wb, fileName);

      return true;
    } catch (error) {
      console.error("Error generating Excel file:", error);
      toast.error("Error generating Excel file. Please try again.");
      return false;
    }
  };

  const handleSubmit = (): void => {
    if (validateForm()) {
      const apiParams = {
        contract: formData.contracts,
        viewFormat: formData.viewFormat,
        reportType: "fuel-tax",
        productType: formData.productType,
        currency: formData.currency,
        reportName: formData.reportName,
      } as FuelTaxReportParams;

      // Add startDate and endDate only for immediate reports
      if (formData.reportType === "immediate") {
        apiParams.startDate = formData.startDate;
        apiParams.endDate = formData.endDate;
      }

      // Add state if included
      if (formData.includeState && formData.state) {
        apiParams.state = formData.state;
      }

      // Add schedule-specific fields for scheduled reports
      if (formData.reportType === "scheduled") {
        if (formData.frequency) {
          apiParams.frequency = formData.frequency;
        }

        const selectedOption = SCHEDULE_JOB_OPTIONS.find(
          (opt) => opt.value === formData.frequency
        );

        if (selectedOption) {
          selectedOption.fields.forEach((field) => {
            const fieldValue = formData[field.name as keyof typeof formData];
            if (fieldValue && fieldValue !== "") {
              apiParams[field.name] = String(fieldValue);
            }
          });
        }

        // Add email if included
        if (formData.includeEmail === "yes" && formData.emailAddress) {
          apiParams.emailAddress = formData.emailAddress;
        }
      }

      runFuelTaxReport(apiParams, {
        onSuccess: (response) => {
          toast.success(`Report generated successfully!\n`);
          setFormData({
            reportType: "scheduled",
            startDate: "2025-07-02",
            endDate: "2025-07-02",
            productType: PRODUCT_TYPE_OPTIONS[0].value,
            currency: CURRENCY_OPTIONS[0].value,
            contracts: CONTRACTS_OPTIONS[0].value,
            viewFormat: VIEW_FORMAT_OPTIONS[0].value,
            state: STATE_OPTIONS[0].value,
            includeState: false,
            frequency: "",
            dailyTime: "",
            weeklyDays: "",
            biweeklyDay: "",
            reportName: "",
            monthly: "",
            quarterlyMonth: "",
            quarterlyDay: "",
            yearlyMonth: "",
            yearlyDay: "",
            includeEmail: "no",
            emailAddress: "",
          });
          if (isImmediateReport(response)) {
            // Handle immediate report response
            toast.success(`Report generated successfully!\n`);
            // Generate Excel file from response
            const excelGenerated = generateExcelFromResponse(response.data);

            if (excelGenerated) {
              toast.success(
                `Report generated successfully!\n` +
                  `Total Records: ${response.data.totalRecords}\n` +
                  `Total Volume: ${response.data.grandTotals.volume.toFixed(2)}\n` +
                  `Total Amount: ${response.data.grandTotals.amount.toFixed(2)}\n\n` +
                  `Excel file has been downloaded!`
              );
            } else {
              toast.success(
                `Report generated successfully!\n` +
                  `Total Records: ${response.data.totalRecords}\n` +
                  `Total Volume: ${response.data.grandTotals.volume.toFixed(2)}\n` +
                  `Total Amount: ${response.data.grandTotals.amount.toFixed(2)}`
              );
            }
          } else if (isScheduledReport(response)) {
            // Handle scheduled report response
            toast.success(`Report generated successfully!\n`);
            if (response.data.length > 0) {
              const schedule = response.data[0];

              toast.success(
                `Schedule created successfully!\n` +
                  `Schedule ID: ${schedule.id}\n` +
                  `Frequency: ${schedule.frequency}\n` +
                  `Next Run: ${new Date(schedule.nextRunAt).toLocaleString()}\n` +
                  `Status: ${schedule.status}`
              );
            } else {
              toast.success("Schedule created successfully!");
            }
          }
        },
        onError: (error: Error) => {
          console.error("Error generating report:", error);
          const errorMessage =
            (error as any)?.response?.data?.message ||
            "Failed to generate report. Please try again.";
          toast.error(errorMessage);
        },
      });
    } else {
      toast.error("Please fix the errors in the form");
    }
  };

  const getVisibleFields = (fields: FieldConfig[]): FieldConfig[] => {
    return fields.filter((field) => {
      if (formData.reportType === "scheduled") {
        return field.showOnScheduled;
      }
      return field.showOnImmediate;
    });
  };

  const shouldShowField = (fieldName: string): boolean => {
    if (fieldName === "state") {
      return formData.includeState;
    }
    return true;
  };

  const renderField = (field: FieldConfig) => {
    if (field.type === "radio" && field.options) {
      return (
        <div className="space-y-1">
          {field.label && (
            <label className="block text-sm text-gray-700 mb-3">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
          )}
          <div className="flex gap-8">
            {field.options.map((option) => (
              <div key={option.value} className="flex items-center">
                <input
                  type="radio"
                  id={`${field.name}-${option.value}`}
                  name={field.name}
                  value={option.value}
                  checked={
                    formData[field.name as keyof FuelTaxFormData] ===
                    option.value
                  }
                  onChange={(e) =>
                    handleInputChange(field.name, e.target.value)
                  }
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                />
                <label
                  htmlFor={`${field.name}-${option.value}`}
                  className="ml-2 text-sm text-gray-700"
                >
                  {option.label}
                </label>
              </div>
            ))}
          </div>
          {errors[field.name] && (
            <p className="text-red-500 text-xs mt-1">{errors[field.name]}</p>
          )}
        </div>
      );
    }

    if (field.type === "checkbox") {
      return (
        <div className="space-y-1">
          <div className="flex items-center">
            <input
              type="checkbox"
              id={field.name}
              checked={formData[field.name as keyof FuelTaxFormData] as boolean}
              onChange={(e) => handleInputChange(field.name, e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            {field.label && (
              <label
                htmlFor={field.name}
                className="ml-2 text-sm text-gray-700"
              >
                {field.label}
              </label>
            )}
          </div>
          {errors[field.name] && (
            <p className="text-red-500 text-xs mt-1">{errors[field.name]}</p>
          )}
        </div>
      );
    }

    return (
      <DynamicInput
        name={field.name}
        label={field.label}
        type={field.type}
        value={
          formData[field.name as keyof FuelTaxFormData] as
            | string
            | number
            | Date
        }
        onChange={(value) => {
          if (typeof value === "object" && "target" in value) {
            handleInputChange(field.name, value.target.value);
          } else {
            handleInputChange(field.name, value as string);
          }
        }}
        error={errors[field.name]}
        required={field.required}
        disabled={field.name === "state" && !formData.includeState}
        options={field.options}
        placeholder={field.placeholder}
        minDate={field.minDate}
        maxDate={field.maxDate}
      />
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className=" mx-auto">
        <div className="bg-blue-100 text-center py-4 rounded-t-lg">
          <h1 className="text-lg font-semibold text-gray-700">
            Fuel Tax Report
          </h1>
        </div>
        <div className="bg-white rounded-b-lg shadow-md">
          <div className="p-6 space-y-6">
            {FORM_SECTIONS.map((section, sectionIndex) => (
              <div
                key={sectionIndex}
                className="border border-gray-300 rounded-lg p-6"
              >
                {section.title && (
                  <h2 className="text-sm font-medium text-gray-700 mb-4">
                    {section.title}
                  </h2>
                )}

                <div className="space-y-4">
                  {getVisibleFields(section.fields).map((field) => {
                    if (!shouldShowField(field.name)) return null;

                    const isDateField =
                      field.name === "startDate" || field.name === "endDate";
                    if (isDateField && formData.reportType === "immediate") {
                      return null;
                    }

                    return <div key={field.name}>{renderField(field)}</div>;
                  })}

                  {/* ✅ KEEP date fields inside loop */}
                  {formData.reportType === "immediate" &&
                    sectionIndex === 0 &&
                    getVisibleFields(section.fields).some(
                      (f) => f.name === "startDate" || f.name === "endDate"
                    ) && (
                      <div className="grid grid-cols-2 gap-6">
                        <DynamicInput
                          name="startDate"
                          label="Start Date"
                          type="date"
                          value={formData.startDate}
                          onChange={(value) =>
                            handleInputChange(
                              "startDate",
                              typeof value === "object" && "target" in value
                                ? value.target.value
                                : (value as string)
                            )
                          }
                          error={errors.startDate}
                          required
                        />
                        <DynamicInput
                          name="endDate"
                          label="End Date"
                          type="date"
                          value={formData.endDate}
                          onChange={(value) =>
                            handleInputChange(
                              "endDate",
                              typeof value === "object" && "target" in value
                                ? value.target.value
                                : (value as string)
                            )
                          }
                          error={errors.endDate}
                          required
                        />
                      </div>
                    )}
                </div>
              </div>
            ))}
            {formData.reportType === "scheduled" && (
              <div className="border border-gray-300 rounded-lg p-6">
                <h3 className="text-sm font-semibold text-gray-900 mb-4">
                  Schedule Job (Select One)
                </h3>
                {errors.frequency && (
                  <p className="text-red-500 text-xs mb-3">
                    {errors.frequency}
                  </p>
                )}
                <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-6">
                  <div className="grid grid-cols-2 gap-x-8 gap-y-6">
                    {SCHEDULE_JOB_OPTIONS.map((option) => {
                      const isSelected = formData.frequency === option.value;

                      return (
                        <div key={option.value} className="space-y-3">
                          <RadioButton
                            id={option.value}
                            checked={isSelected}
                            value={option.value}
                            onChange={() => {
                              setFormData((prev) => {
                                const resetFields: Record<string, string> = {};
                                SCHEDULE_JOB_OPTIONS.forEach((opt) => {
                                  if (opt.value !== option.value) {
                                    opt.fields.forEach((field) => {
                                      resetFields[field.name] = "";
                                    });
                                  }
                                });

                                return {
                                  ...prev,
                                  ...resetFields,
                                  frequency: option.value,
                                };
                              });
                            }}
                            label={option.label}
                          />

                          <div className="pl-6 gap-3 flex items-center">
                            {option.fields.map((field) => (
                              <div key={field.name} className="flex-1">
                                <DynamicInput
                                  name={field.name}
                                  label={field.label}
                                  type={field.type}
                                  value={getFieldValue(field.name)}
                                  onChange={(e) =>
                                    handleInputChange(field.name, String(e))
                                  }
                                  error={errors[field.name]}
                                  required={field.required}
                                  options={field.options}
                                  placeholder={field.placeholder}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {formData.frequency === "quarterly" && (
                    <div className="space-y-1">
                      <p className="text-xs text-red-400 italic">
                        Select the day and month you would like the quarter to
                        begin
                      </p>
                      <p className="text-xs text-red-400 italic">
                        Example for a Quarterly Report - selecting Month 4, Day
                        1 will produce a report for the reporting period of
                        April 1 through June 30, delivered on July 1 and then at
                        the end of each quarter thereafter.
                      </p>
                    </div>
                  )}

                  {formData.frequency === "yearly" && (
                    <div>
                      <p className="text-xs text-red-400 italic">
                        Select the day and month you would like the Year to
                        begin
                      </p>
                    </div>
                  )}

                  <div className="pt-4 border-t border-gray-200">
                    <h4 className="text-sm font-medium text-gray-900 mb-3">
                      Email Options
                    </h4>
                    <div className="flex items-center gap-6 mb-3">
                      <label className="flex items-center cursor-pointer">
                        <input
                          type="radio"
                          value="yes"
                          checked={formData.includeEmail === "yes"}
                          onChange={(e) =>
                            handleChange("includeEmail", e.target.value)
                          }
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                        />
                        <span className="ml-2 text-sm font-medium text-gray-900">
                          Include Email Address
                        </span>
                      </label>
                      <label className="flex items-center cursor-pointer">
                        <input
                          type="radio"
                          value="no"
                          checked={formData.includeEmail === "no"}
                          onChange={(e) =>
                            handleChange("includeEmail", e.target.value)
                          }
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                        />
                        <span className="ml-2 text-sm font-medium text-gray-900">
                          No Email
                        </span>
                      </label>
                    </div>
                    {formData.includeEmail === "yes" && (
                      <div className="pl-6">
                        <input
                          type="email"
                          value={formData.emailAddress}
                          onChange={(e) =>
                            handleChange("emailAddress", e.target.value)
                          }
                          placeholder="Enter email address"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <p className="text-xs text-red-500 mt-1 italic">
                          (Optional)
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="text-center pt-4">
          <DynamicButton
            label={isPending ? "Generating..." : "Submit"}
            onClick={handleSubmit}
            variant="primary"
            icon={<Play size={14} />}
            size="md"
            className="!text-white rounded-full"
            disabled={isPending}
          />
        </div>
      </div>
    </div>
  );
};

export default FuelTax;
