import React from "react";
import { scheduleJobOptions } from "../../../../constants/scheduleFields";
import type { FormData, InputProps } from "../../../../types/FormReportTypes";
import RadioButton from "../../../../components/ui/RadioButton";

interface ReportTypeSectionProps {
  formData: FormData;
  errors: Record<string, string>;
  handleInputChange: (name: string, value: string) => void;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  InputComponent: React.ComponentType<InputProps>;
}

const ReportTypeSection: React.FC<ReportTypeSectionProps> = ({
  formData,
  errors,
  handleInputChange,
  setFormData,
  InputComponent,
}) => {
  return (
    <div className="pb-3 ">
      <h3 className="text-sm font-semibold text-gray-900 mb-4">Report Type</h3>

      <div className="flex items-center gap-6 mb-4">
        {/* Schedule Report */}
        <RadioButton
          id="scheduleReport-yes"
          name="scheduleReport"
          value="yes"
          checked={formData.scheduleReport === "yes"}
          onChange={() =>
            setFormData((prev) => ({
              ...prev,
              scheduleReport: "yes",
              // Reset one-time specific fields
              startDate: "",
              endDate: "",
            }))
          }
          label="Schedule Report"
        />
        {/* One-Time Report */}
        <RadioButton
          id="scheduleReport-no"
          name="scheduleReport"
          checked={formData.scheduleReport === "no"}
          value="yes"
          onChange={() =>
            setFormData((prev) => ({
              ...prev,
              scheduleReport: "no",
              // Reset schedule-related fields
              selectedScheduleType: "",
              dailyTime: "",
              weeklyDay: "",
              biweeklyDay: "",
              monthly: "",
              quarterlyMonth: "",
              quarterlyDay: "",
              yearlyMonth: "",
              yearlyDay: "",
              emailAddress: "",
              includeEmail: "no",
            }))
          }
          label="One-Time Report"
        />
      </div>

      {formData.scheduleReport === "yes" && (
        <div className="pl-6 space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">
            Schedule Job (Select One)
          </h3>

          <div className="bg-white border border-gray-200 rounded-lg p-6 space-y-6">
            <div className="grid grid-cols-2 gap-x-8 gap-y-6">
              {scheduleJobOptions.map((option) => {
                const isSelected =
                  formData.selectedScheduleType === option.value;

                return (
                  <div key={option.value} className="space-y-3">
                    <RadioButton
                      id={option.value}
                      name="scheduleType"
                      checked={isSelected}
                      value={option.value}
                      onChange={() => {
                        setFormData((prev) => {
                          // Reset only fields from *other* schedule types
                          const resetFields: Record<string, string> = {};
                          scheduleJobOptions.forEach((opt) => {
                            if (opt.value !== option.value) {
                              opt.fields.forEach((field) => {
                                resetFields[field.name] = ""; // clear only non-selected schedule fields
                              });
                            }
                          });

                          return {
                            ...prev,
                            ...resetFields, // clear unselected schedule type fields
                            selectedScheduleType: option.value, // update selected type
                          };
                        });
                      }}
                      label={option.label}
                    />

                    {/* Always show fields, regardless of selected state */}
                    <div className="pl-6 gap-3 flex items-center">
                      {option.fields.map((field) => (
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
                            placeholder={field.placeholder}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {formData.selectedScheduleType === "quarterly" && (
              <div className="col-span-2 space-y-1">
                <p className="text-xs text-red-400 italic">
                  Select the day and month you would like the quarter to begin
                </p>
                <p className="text-xs text-red-400 italic">
                  Example for a Quarterly Report - selecting Month 4, Day 1 will
                  produce a report for the reporting period of April 1 through
                  June 30, delivered on July 1 and then at the end of each
                  quarter thereafter.
                </p>
              </div>
            )}

            {formData.selectedScheduleType === "yearly" && (
              <div className="col-span-2">
                <p className="text-xs text-red-400 italic">
                  Select the day and month you would like the Year to begin
                </p>
              </div>
            )}

            <div className="pt-4 border-t border-gray-200">
              <h4 className="text-sm font-medium text-gray-900 mb-3">
                Email Options
              </h4>
              <div className="flex items-center gap-6 mb-3">
                <RadioButton
                  id="emailAddress-yes"
                  name="includeEmail"
                  checked={formData.includeEmail === "yes"}
                  value="no"
                  onChange={() =>
                    setFormData((prev) => ({
                      ...prev,
                      includeEmail: "yes",
                    }))
                  }
                  label="Include Email Address"
                />
                <div className="flex items-center">
                  <input
                    type="radio"
                    id="emailAddress-no"
                    name="includeEmail"
                    checked={formData.includeEmail === "no"}
                    onChange={() =>
                      setFormData((prev) => ({
                        ...prev,
                        includeEmail: "no",
                      }))
                    }
                    className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <label
                    htmlFor="emailAddress-no"
                    className="ml-2 text-sm font-medium text-gray-900"
                  >
                    No Email
                  </label>
                </div>
              </div>
              {formData.includeEmail === "yes" && (
                <div className="pl-6">
                  <InputComponent
                    name="emailAddress"
                    label=""
                    type="email"
                    value={formData.emailAddress}
                    onChange={(e: string) =>
                      handleInputChange("emailAddress", e)
                    }
                    placeholder="Enter email address"
                    required={false}
                  />
                  <p className="text-xs text-red-500 mt-1 italic">(Optional)</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportTypeSection;
