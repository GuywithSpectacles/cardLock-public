import React, { useState, useEffect } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { displayFeaturesFields } from "../../../../constants/displayFeaturesFields";
import type { FormData, InputProps } from "../../../../types/FormReportTypes";

interface DisplayFeaturesSectionProps {
  formData: {
    displayFeatureOptions: string[];
    [key: string]: string | string[] | boolean | undefined;
  };
  handleInputChange: (name: string, value: string) => void;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  InputComponent: React.ComponentType<InputProps>;
}

const DisplayFeaturesSection: React.FC<DisplayFeaturesSectionProps> = ({
  formData,
  handleInputChange,
  setFormData,
  InputComponent,
}) => {
  const [showDisplayFeatures, setShowDisplayFeatures] = useState(false);

  // 👇 Automatically expand if there’s any display feature data when editing
  useEffect(() => {
    const hasDisplayFeatureData =
      Array.isArray(formData.displayFeatureOptions) &&
      formData.displayFeatureOptions.length > 0;

    if (hasDisplayFeatureData) {
      setShowDisplayFeatures(true);
    }
  }, [formData.displayFeatureOptions]);

  const handleCheckboxChange = (
    fieldName: string,
    checked: boolean,
    isSelect = false
  ) => {
    setFormData((prev) => {
      const currentOptions = Array.isArray(prev.displayFeatureOptions)
        ? prev.displayFeatureOptions
        : [];

      const updatedOptions = checked
        ? [...currentOptions, fieldName]
        : currentOptions.filter((opt) => opt !== fieldName);

      return {
        ...prev,
        displayFeatureOptions: updatedOptions,
        [fieldName]: isSelect
          ? checked
            ? (prev[fieldName] ?? "") // keep current value or empty string
            : "" // clear value if unchecked
          : checked
            ? true
            : false,
      };
    });
  };

  const isChecked = (fieldName: string) => {
    return Array.isArray(formData.displayFeatureOptions)
      ? formData.displayFeatureOptions.includes(fieldName)
      : false;
  };

  return (
    <div className="border border-gray-200 rounded-lg">
      <button
        type="button"
        onClick={() => setShowDisplayFeatures(!showDisplayFeatures)}
        className="w-full px-4 py-3 bg-[#DEEDFC] text-left text-sm font-medium text-gray-700 hover:bg-[#cde3f8] flex items-center justify-between rounded-t-lg"
      >
        <span>Hide / Show Display Features Optional Information</span>
        {showDisplayFeatures ? (
          <ChevronUp className="w-4 h-4" />
        ) : (
          <ChevronDown className="w-4 h-4" />
        )}
      </button>

      {showDisplayFeatures && (
        <div className="p-6 border-t border-gray-200">
          <h3 className="text-sm font-medium text-gray-900 mb-4">
            Display Features (Optional - Select multiple)
          </h3>

          <div className="space-y-4">
            {displayFeaturesFields.map((field) => (
              <div key={field.name}>
                {field.type === "checkbox" ? (
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id={`displayFeature-${field.name}`}
                      checked={isChecked(field.name)}
                      onChange={(e) =>
                        handleCheckboxChange(field.name, e.target.checked)
                      }
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label
                      htmlFor={`displayFeature-${field.name}`}
                      className="ml-2 text-sm text-gray-700"
                    >
                      {field.label}
                    </label>
                    {field.helperText && (
                      <span className="ml-2 text-sm text-gray-500">
                        {field.helperText}
                      </span>
                    )}
                  </div>
                ) : field.type === "select" ? (
                  <div className="space-y-2">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id={`displayFeature-${field.name}`}
                        checked={isChecked(field.name)}
                        onChange={(e) =>
                          handleCheckboxChange(field.name, e.target.checked)
                        }
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                      />
                      <label
                        htmlFor={`displayFeature-${field.name}`}
                        className="ml-2 text-sm text-gray-700"
                      >
                        {field.label}
                      </label>
                    </div>
                    {isChecked(field.name) && (
                      <div className="ml-6 max-w-xs">
                        <InputComponent
                          name={field.name}
                          label=""
                          type="select"
                          value={(formData[field.name] as string) ?? ""}
                          onChange={(e: string) =>
                            handleInputChange(field.name, e)
                          }
                          options={field.options}
                          required={false}
                        />
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default DisplayFeaturesSection;
