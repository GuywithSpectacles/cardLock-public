// components/DynamicInput.tsx
import React from "react";
import { Link } from "lucide-react";
import DynamicSelect from "./DynamicSelect";
import DynamicDatePicker from "./DynamicDatePicker";

interface Option {
  value: string;
  label: string;
}

type InputType =
  | "text"
  | "email"
  | "number"
  | "select"
  | "date"
  | "textarea"
  | string;

export interface DynamicInputProps {
  name: string;
  label?: string;
  type: InputType;
  value?: string | number | Date;
  onChange: (
    e:
      | React.ChangeEvent<
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
        >
      | Date
      | number
      | undefined
      | string
  ) => void;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  options?: Option[];
  placeholder?: string;
  minDate?: string;
  maxDate?: string;
}

const DynamicInput: React.FC<DynamicInputProps> = ({
  name,
  label = "",
  type,
  value,
  onChange,
  error,
  required = false,
  disabled = false,
  options = [],
  placeholder,
  minDate,
  maxDate,
  ...props
}) => {
  const baseInputClasses =
    "w-full px-3 py-2 border bg-transparent text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent";
  const errorClasses = error ? "border-red-500" : "border-gray-300";
  const inputClasses = `${baseInputClasses} ${errorClasses} ${
    type !== "textarea" ? "rounded-full" : "rounded-lg"
  }`;

  const getPlaceholder = () => {
    if (placeholder) return placeholder;
    if (name === "website") return "Website";
    return "Type here";
  };

  // Convert value to string for input rendering
  const inputValue = (() => {
    if (value == null) return "";
    if (type === "date" && value instanceof Date)
      return value.toISOString().split("T")[0];
    if (type === "number") return value.toString();
    return value as string;
  })();

  // Handle onChange for standard inputs
  const handleInputChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const val = event.target.value;
    if (type === "number") {
      onChange(val === "" ? undefined : Number(val));
    } else {
      onChange(event);
    }
  };

  // Handle onChange for custom components
  // In DynamicInput.tsx
  const handleValueChange = (newValue: string | undefined) => {
    let transformedValue: string | Date | undefined = newValue;
    if (type === "date" && newValue) {
      const date = new Date(newValue);
      transformedValue = isNaN(date.getTime()) ? undefined : date;
    }
    onChange(transformedValue ?? ""); // Ensure a default value if undefined
  };
  const renderInput = () => {
    switch (type) {
      case "textarea":
        return (
          <textarea
            id={name}
            name={name}
            value={inputValue}
            onChange={handleInputChange}
            disabled={disabled}
            className={`${inputClasses} resize-none h-24`}
            placeholder={getPlaceholder()}
            {...props}
          />
        );

      case "select":
        return (
          <DynamicSelect
            name={name}
            value={inputValue}
            onChange={handleValueChange}
            options={options}
            placeholder={getPlaceholder()}
            disabled={disabled}
            error={error}
          />
        );

      case "date":
        return (
          <DynamicDatePicker
            name={name}
            value={inputValue}
            onChange={handleValueChange}
            placeholder={getPlaceholder()}
            disabled={disabled}
            error={error}
            minDate={minDate}
            maxDate={maxDate}
          />
        );

      default:
        return (
          <div className="relative">
            <input
              id={name}
              name={name}
              type={type}
              value={inputValue}
              onChange={handleInputChange}
              disabled={disabled}
              className={inputClasses}
              placeholder={getPlaceholder()}
              {...props}
            />
            {name === "website" && (
              <Link className="absolute right-3 top-2.5 h-5 w-5 text-gray-400 pointer-events-none" />
            )}
          </div>
        );
    }
  };

  return (
    <div className="space-y-1">
      <label htmlFor={name} className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      {renderInput()}
      {/* {error && <p className="text-red-500 text-xs mt-1">{error}</p>} */}
    </div>
  );
};

export default DynamicInput;
