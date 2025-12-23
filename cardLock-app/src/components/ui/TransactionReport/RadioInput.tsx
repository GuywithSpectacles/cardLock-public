import React from "react";
import type { RadioGroupProps } from "../../../types/FormReportTypes";

export const RadioGroup: React.FC<RadioGroupProps> = ({
  name,
  value,
  options,
  onChange,
  className = "flex items-center gap-6",
}) => {
  return (
    <div className={className}>
      {options.map((option) => (
        <div key={option.value} className="flex items-center">
          <input
            type="radio"
            id={`${name}-${option.value}`}
            name={name}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300"
          />
          <label
            htmlFor={`${name}-${option.value}`}
            className="ml-2 text-sm font-medium text-gray-900"
          >
            {option.label}
          </label>
        </div>
      ))}
    </div>
  );
};
