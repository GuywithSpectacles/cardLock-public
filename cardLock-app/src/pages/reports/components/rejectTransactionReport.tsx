import React, { useState } from "react";
import { Play } from "lucide-react";
import {
  FORM_SECTIONS,
  SCHEDULE_JOB_OPTIONS,
  type FieldConfig,
  type FormErrors,
  type RejectTransactionReport,
} from "../../../constants/rejectTransactionReport";
import RadioButton from "../../../components/ui/RadioButton";
import DynamicInput from "../../../components/ui/DynamicInput";
import DynamicButton from "../../../components/ui/DynamicTable/DynamicButton";
import toast from "react-hot-toast";
import type { ScheduledReportResponse } from "../hooks/useReportQueries";
import { useMutation } from "@tanstack/react-query";
import { api } from "../../../api/api";
import type {
  RejectTransactionImmediateParams,
  RejectTransactionScheduledParams,
} from "../hooks/useRejectFixedCardReports";
import {
  generateRejectReportExcel,
  type RejectTransactionImmediateResponse,
} from "../utils/excelReportReject";

const RejectTransactionReportForm: React.FC = () => {
  const [formData, setFormData] = useState<RejectTransactionReport>({
    reportName: "",
    reportType: "immediate",
    startDate: "",
    endDate: "",
    viewFormat: "",
    description: "",
    policy: "",
    cardNumber: "",
    locationId: "",
    invoice: "",

    frequency: "",
    dailyTime: "",
    weeklyDays: "",
    biweeklyDay: "",
    monthlyDay: "",
    quarterlyStartMonth: "",
    quarterlyStartDay: "",
    yearlyMonth: "",
    yearlyDay: "",
    includeEmail: "no",
    emailAddress: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isPending, setIsPending] = useState(false);
  const immediateReportMutation = useMutation<
    RejectTransactionImmediateResponse,
    Error,
    RejectTransactionImmediateParams
  >({
    mutationFn: async (params) => {
      const { data } = await api.get<RejectTransactionImmediateResponse>(
        "/reports/reject-transaction",
        { params }
      );
      return data;
    },
  });

  const scheduledReportMutation = useMutation<
    ScheduledReportResponse,
    Error,
    RejectTransactionScheduledParams
  >({
    mutationFn: async (params) => {
      const { data } = await api.get<ScheduledReportResponse>(
        "/reports/reject-transaction",
        { params }
      );
      return data;
    },
  });

  const handleInputChange = (
    name: string,
    value: string | boolean | { target: { value: string } }
  ) => {
    let newValue =
      typeof value === "object" && value !== null && "target" in value
        ? value.target.value
        : value;

    // ✅ If this field is a Date object, convert to ISO string
    if (value instanceof Date) {
      newValue = value.toISOString().split("T")[0];
    }

    // ✅ For date fields, ensure the value is in YYYY-MM-DD format or empty
    if (
      name.includes("Date") &&
      typeof newValue === "string" &&
      newValue !== ""
    ) {
      // If it's already in YYYY-MM-DD format, keep it
      if (/^\d{4}-\d{2}-\d{2}$/.test(newValue)) {
        // Valid format, keep the value
      }
      // If it's a valid date but not in the right format, try to convert it
      else if (!isNaN(Date.parse(newValue))) {
        try {
          newValue = new Date(newValue).toISOString().split("T")[0];
        } catch {
          newValue = "";
        }
      }
      // If it's not a valid date at all, clear it
      else {
        newValue = "";
      }
    }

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
  const handleChange = (name: string, value: string | boolean) => {
    handleInputChange(name, value);
  };

  const getFieldValue = (fieldName: string): string => {
    const value = formData[fieldName];
    return typeof value === "string" ? value : "";
  };

  const shouldShowField = (fieldName: string): boolean => {
    if (fieldName === "reportName") {
      return formData.reportType === "scheduled";
    }
    if (fieldName === "startDate" || fieldName === "endDate") {
      return formData.reportType === "immediate";
    }
    return true;
  };

  const getVisibleFields = (fields: FieldConfig[]) => {
    return fields.filter((field) => {
      if (formData.reportType === "scheduled") {
        return field.showOnScheduled !== false;
      } else {
        return field.showOnImmediate !== false;
      }
    });
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};
    if (formData.startDate && formData.endDate) {
      const start = new Date(formData.startDate);
      const end = new Date(formData.endDate);

      // Calculate difference in milliseconds
      const diffMs = end.getTime() - start.getTime();

      // Convert milliseconds to days (including fractional)
      const diffDays = diffMs / (1000 * 60 * 60 * 24);

      if (diffDays > 30) {
        newErrors.endDate = "The date range cannot exceed 29 days.";
      } else if (diffDays < 0) {
        newErrors.endDate = "End Date cannot be before Start Date.";
      }
    }
    FORM_SECTIONS.forEach((section) => {
      section.fields.forEach((field) => {
        if (field.required && shouldShowField(field.name)) {
          const value = formData[field.name];
          if (!value || (typeof value === "string" && value.trim() === "")) {
            newErrors[field.name] = `${field.label || field.name} is required`;
          }
        }
      });
    });

    if (formData.reportType === "scheduled") {
      if (!formData.frequency) {
        newErrors.frequency = "Please select a schedule frequency";
      } else {
        const selectedSchedule = SCHEDULE_JOB_OPTIONS.find(
          (opt) => opt.value === formData.frequency
        );
        if (selectedSchedule) {
          selectedSchedule.fields.forEach((field) => {
            const value = formData[field.name];
            if (
              field.required &&
              (!value || (typeof value === "string" && value.trim() === ""))
            ) {
              newErrors[field.name] = `${field.label} is required`;
            }
          });
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validateForm()) {
      toast.error("Please fill in all required fields");
      return;
    }
    setIsPending(true);
    const isScheduled = formData.reportType === "scheduled";

    if (isScheduled) {
      const params: RejectTransactionScheduledParams = {
        reportName: formData.reportName,
        frequency:
          formData.frequency as RejectTransactionScheduledParams["frequency"],
        viewFormat: formData.viewFormat as "Excel" | "CSV",
        timezone: "America/Chicago",
        description: formData.description,
      };

      if (formData.includeEmail === "yes" && formData.emailAddress) {
        params.emailAddress = formData.emailAddress;
      }

      const selectedSchedule = SCHEDULE_JOB_OPTIONS.find(
        (opt) => opt.value === formData.frequency
      );
      if (selectedSchedule) {
        selectedSchedule.fields.forEach((field) => {
          const value = formData[field.name];
          if (value) {
            // Compare the runtime type as a string without using 'any'
            if (String(field.type) === "number") {
              params[field.name as keyof RejectTransactionScheduledParams] =
                Number(value) as never;
            } else {
              params[field.name as keyof RejectTransactionScheduledParams] =
                value as never;
            }
          }
        });
      }

      if (formData.policy) params.policy = formData.policy;
      if (formData.cardNumber) params.cardNumber = formData.cardNumber;
      if (formData.locationId) params.locationId = formData.locationId;
      if (formData.invoice) params.invoice = formData.invoice;

      scheduledReportMutation.mutate(params, {
        onSuccess: (data) => {
          toast.success(
            `Scheduled report "${data.data.reportName}" created successfully!`
          );
          setFormData({
            reportName: "",
            reportType: "immediate",
            startDate: "",
            endDate: "",
            viewFormat: "",
            description: "",
            policy: "",
            cardNumber: "",
            locationId: "",
            invoice: "",
            frequency: "",
            dailyTime: "",
            weeklyDays: "",
            biweeklyDay: "",
            monthlyDay: "",
            quarterlyStartMonth: "",
            quarterlyStartDay: "",
            yearlyMonth: "",
            yearlyDay: "",
            includeEmail: "no",
            emailAddress: "",
          });
          setIsPending(false);
        },
        onError: (error) => {
          setIsPending(false);
          toast.error(`Failed to create scheduled report: ${error.message}`);
        },
      });
    } else {
      const params: RejectTransactionImmediateParams = {
        startDate: formData.startDate,
        endDate: formData.endDate,
        viewFormat: formData.viewFormat as "Excel" | "CSV",
      };

      if (formData.policy) params.policy = formData.policy;
      if (formData.cardNumber) params.cardNumber = formData.cardNumber;
      if (formData.locationId) params.locationId = formData.locationId;
      if (formData.invoice) params.invoice = formData.invoice;

      // 🧩 Trigger TanStack mutation (uses Axios internally)
      immediateReportMutation.mutate(params, {
        onSuccess: (data: RejectTransactionImmediateResponse) => {
          setIsPending(false); // Set isPending to false when the mutation is successful
          toast.success(`Immediate report generated successfully!`);
          generateRejectReportExcel(data);
          setFormData({
            reportName: "",
            reportType: "immediate",
            startDate: "",
            endDate: "",
            viewFormat: "",
            description: "",
            policy: "",
            cardNumber: "",
            locationId: "",
            invoice: "",
            frequency: "",
            dailyTime: "",
            weeklyDays: "",
            biweeklyDay: "",
            monthlyDay: "",
            quarterlyStartMonth: "",
            quarterlyStartDay: "",
            yearlyMonth: "",
            yearlyDay: "",
            includeEmail: "no",
            emailAddress: "",
          });
        },
        onError: (error) => {
          setIsPending(false); // Set isPending to false when there's an error
          toast.error(`Failed to generate report: ${error.message}`);
        },
      });
    }
  };
  const renderField = (field: FieldConfig) => {
    if (field.type === "radio" && field.options) {
      return (
        <div className="space-y-2">
          {field.label && (
            <label className="block text-sm font-medium text-gray-700">
              {field.label}
              {field.required && <span className="text-red-500 ml-1">*</span>}
            </label>
          )}
          <div className="flex gap-6">
            {field.options.map((option) => (
              <RadioButton
                key={option.value}
                id={`${field.name}-${option.value}`}
                name={field.name}
                value={option.value}
                checked={getFieldValue(field.name) === option.value}
                onChange={(value) => handleInputChange(field.name, value)}
                label={option.label}
              />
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
        <div className="flex items-center">
          <input
            type="checkbox"
            id={field.name}
            name={field.name}
            checked={!!formData[field.name]}
            onChange={(e) => handleInputChange(field.name, e.target.checked)}
            className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label
            htmlFor={field.name}
            className="ml-2 text-sm font-medium text-gray-900"
          >
            {field.label}
          </label>
        </div>
      );
    }

    return (
      <DynamicInput
        name={field.name}
        label={field.label}
        type={field.type}
        value={getFieldValue(field.name)}
        onChange={(value) => {
          if (typeof value === "object" && "target" in value) {
            handleInputChange(field.name, value.target.value);
          } else {
            handleInputChange(field.name, String(value));
          }
        }}
        error={errors[field.name]}
        required={field.required}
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
            Reject Transaction Report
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

                    if (field.gridColumn === "half") {
                      const halfFields = getVisibleFields(
                        section.fields
                      ).filter(
                        (f) =>
                          f.gridColumn === "half" && shouldShowField(f.name)
                      );
                      const fieldIndex = halfFields.indexOf(field);

                      if (fieldIndex % 2 === 0) {
                        const nextField = halfFields[fieldIndex + 1];
                        return (
                          <div
                            key={field.name}
                            className="grid grid-cols-2 gap-6"
                          >
                            <div>{renderField(field)}</div>
                            {nextField && <div>{renderField(nextField)}</div>}
                          </div>
                        );
                      }
                      return null;
                    }

                    return <div key={field.name}>{renderField(field)}</div>;
                  })}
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
                                  onChange={(e) => {
                                    if (typeof e === "boolean") {
                                      handleInputChange(field.name, e);
                                    } else if (
                                      e &&
                                      typeof e === "object" &&
                                      "target" in e
                                    ) {
                                      handleInputChange(
                                        field.name,
                                        e.target.value
                                      );
                                    } else {
                                      handleInputChange(field.name, String(e));
                                    }
                                  }}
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
                      Description
                    </h4>
                    <DynamicInput
                      name="description"
                      type="text"
                      value={formData.description}
                      onChange={(e) => {
                        if (typeof e === "object" && "target" in e) {
                          handleChange("description", e.target.value);
                        } else {
                          handleChange("description", String(e));
                        }
                      }}
                      placeholder="Enter description"
                    />
                  </div>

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

export default RejectTransactionReportForm;
