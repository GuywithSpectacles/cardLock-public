import { useState } from "react";
import { matchBySections } from "../../../../constants/matchByFields";
import type { FormData, InputProps } from "../../../../types/FormReportTypes";
import { ChevronDown, ChevronUp } from "lucide-react";

interface MatchBySectionProps {
  formData: {
    selectedMatchBySections: string[];
    [key: string]: string | string[] | boolean | undefined;
  };
  handleInputChange: (name: string, value: string | boolean) => void;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  InputComponent: React.ComponentType<InputProps>;
  policyOptions?: { value: string; label: string }[];
  cardNumberOptions?: { value: string; label: string }[];
  cardHolderOptions?: { value: string; label: string }[];
}

const MatchBySection: React.FC<MatchBySectionProps> = ({
  formData,
  handleInputChange,
  setFormData,
  InputComponent,
  policyOptions,
  cardNumberOptions,
  cardHolderOptions,
}) => {
  const [showMatchBy, setShowMatchBy] = useState(true);

  const handleCheckboxChange = (sectionValue: string, checked: boolean) => {
    setFormData((prev) => {
      const currentSections = Array.isArray(prev.selectedMatchBySections)
        ? prev.selectedMatchBySections
        : [];

      let newSections = currentSections;
      if (checked) {
        newSections = [...currentSections, sectionValue];
      } else {
        newSections = currentSections.filter((opt) => opt !== sectionValue);
      }

      // Clear all fields associated with this section when unchecked
      const section = matchBySections.find((s) => s.value === sectionValue);
      const fieldNames = section?.fields?.map((f) => f.name) || [];

      const clearedFields = fieldNames.reduce(
        (acc, name) => {
          acc[name] = "";
          return acc;
        },
        {} as Record<string, string>
      );

      // Special case for booleans like cityExactMatch

      return {
        ...prev,
        selectedMatchBySections: newSections,
        ...clearedFields,
      };
    });
  };
  const isChecked = (sectionValue: string) => {
    return Array.isArray(formData.selectedMatchBySections)
      ? formData.selectedMatchBySections.includes(sectionValue)
      : false;
  };

  return (
    <div className="border border-gray-200 rounded-lg">
      <button
        type="button"
        onClick={() => setShowMatchBy(!showMatchBy)}
        className="w-full px-4 py-3 bg-[#DEEDFC] text-left text-sm font-medium text-gray-700 hover:bg-[#cae0f5] flex items-center justify-between rounded-t-lg"
      >
        <span>Hide / Show Match By Optional Information</span>
        {showMatchBy ? (
          <ChevronUp className="w-4 h-4" />
        ) : (
          <ChevronDown className="w-4 h-4" />
        )}
      </button>

      {showMatchBy && (
        <div className="p-6 border-t border-gray-200">
          <h3 className="text-sm font-medium text-gray-900 mb-2">
            Match By (Optional)
          </h3>
          <p className="text-sm text-blue-600 mb-4">
            Select one or more matching criteria
          </p>

          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <div className="grid grid-cols-2 gap-x-8 gap-y-6">
              {matchBySections.map((section) => {
                const isSelected = isChecked(section.value);
                const fields = section.fields || [];

                return (
                  <div key={section.value} className="space-y-3">
                    {/* Section Checkbox */}
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id={`matchby-${section.value}`}
                        checked={isSelected}
                        onChange={(e) =>
                          handleCheckboxChange(section.value, e.target.checked)
                        }
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <label
                        htmlFor={`matchby-${section.value}`}
                        className="ml-2 text-sm font-medium text-gray-700"
                      >
                        {section.label}
                      </label>
                    </div>

                    {/* Field inputs */}
                    {fields.length > 0 && (
                      <div className="pl-6 space-y-2">
                        {fields.map((field, index) => {
                          // Handle range fields (like Odometer Min/Max)
                          const isRangeField = field.isRange;

                          if (isRangeField) {
                            const isFirstRangeField =
                              index === 0 || !fields[index - 1]?.isRange;

                            if (!isFirstRangeField) {
                              return null;
                            }

                            const rangeFields = fields.filter((f) => f.isRange);

                            return (
                              <div key={field.name} className="flex gap-3">
                                {rangeFields.map((rangeField) => (
                                  <div key={rangeField.name} className="flex-1">
                                    <InputComponent
                                      name={rangeField.name}
                                      label=""
                                      type={rangeField.type}
                                      value={
                                        (formData[rangeField.name] as string) ??
                                        ""
                                      }
                                      onChange={(e: string) =>
                                        handleInputChange(rangeField.name, e)
                                      }
                                      placeholder={rangeField.placeholder}
                                      required={false}
                                    />
                                  </div>
                                ))}
                              </div>
                            );
                          }

                          // Handle checkbox fields (NEW - THIS WAS MISSING!)
                          if (field.type === "checkbox") {
                            return (
                              <div
                                key={field.name}
                                className="flex items-center mt-2"
                              >
                                <input
                                  type="checkbox"
                                  id={field.name}
                                  name={field.name}
                                  checked={Boolean(formData[field.name])}
                                  onChange={(e) =>
                                    handleInputChange(
                                      field.name,
                                      e.target.checked
                                    )
                                  }
                                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                                />
                                <label
                                  htmlFor={field.name}
                                  className="ml-2 text-sm text-gray-700"
                                >
                                  {field.label}
                                </label>
                              </div>
                            );
                          }

                          // Handle radio group
                          if (field.type === "radio" && field.options) {
                            return (
                              <div key={field.name} className="space-y-2 mt-2">
                                {field.options.map((option) => (
                                  <div
                                    key={option.value}
                                    className="flex items-center"
                                  >
                                    <input
                                      type="radio"
                                      id={`${field.name}-${option.value}`}
                                      name={field.name}
                                      checked={
                                        formData[field.name] === option.value
                                      }
                                      onChange={() =>
                                        handleInputChange(
                                          field.name,
                                          option.value
                                        )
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
                            );
                          }

                          // Handle normal inputs (text, select, number, etc.)
                          return (
                            <InputComponent
                              key={field.name}
                              name={field.name}
                              label=""
                              type={field.type}
                              value={(formData[field.name] as string) ?? ""}
                              onChange={(e: string) =>
                                handleInputChange(field.name, e)
                              }
                              options={
                                field.name === "policyList"
                                  ? policyOptions
                                  : field.name === "cardNumberList"
                                    ? cardNumberOptions
                                    : field.name === "cardHolderList"
                                      ? cardHolderOptions
                                      : field.options
                              }
                              required={false}
                              placeholder={field.placeholder}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MatchBySection;
