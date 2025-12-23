import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

interface Option {
  value: string;
  label: string;
}

interface DynamicSelectProps {
  name: string;
  value?: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  extraClasses?: string;
  disabled?: boolean;
  error?: string;
}

const DynamicSelect: React.FC<DynamicSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = "Select option",
  extraClasses,
  disabled = false,
  error = "",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const selectRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedOption = options.find((option) => option.value === value);
  const displayValue = selectedOption ? selectedOption.label : "";

  // ✅ Filter options (case-insensitive)
  const filteredOptions = options.filter((option) =>
    option.label.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // ✅ Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        selectRef.current &&
        !selectRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;
    setIsOpen((prev) => !prev);
    if (!isOpen) {
      // Focus input after dropdown opens
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  };

  const handleOptionClick = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
    setSearchTerm("");
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && filteredOptions.length > 0) {
      e.preventDefault();
      handleOptionClick(filteredOptions[0].value);
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setSearchTerm("");
    }
  };

  const baseClasses =
    "w-full px-3 py-2 border rounded-full text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent";
  const errorClasses = error ? "border-red-500" : "border-gray-300";
  const disabledClasses = disabled
    ? "opacity-50 cursor-not-allowed"
    : "cursor-pointer";

  return (
    <div className="relative" ref={selectRef}>
      {/* Input field */}
      <div
        className={`${baseClasses} ${errorClasses} ${disabledClasses} ${extraClasses} flex items-center justify-between rounded-full`}
        onClick={handleToggle}
      >
        {isOpen ? (
          <input
            ref={inputRef}
            type="text"
            value={searchTerm}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="flex-1 outline-none bg-transparent"
            disabled={disabled}
          />
        ) : (
          <span className={displayValue ? "text-gray-900" : "text-gray-500"}>
            {displayValue || placeholder}
          </span>
        )}
        <ChevronDown
          className={`h-5 w-5 text-gray-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </div>

      {/* Dropdown */}
      {isOpen && !disabled && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-auto">
          {filteredOptions.length === 0 ? (
            <div className="px-3 py-2 text-gray-500 text-sm">
              No options found
            </div>
          ) : (
            filteredOptions.map((option, index) => (
              <div
                key={`${option.value}-${index}`} // ✅ Unique key fix
                className={`px-3 py-2 cursor-pointer hover:bg-gray-100 flex items-center justify-between text-sm ${
                  value === option.value
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-900"
                }`}
                onClick={() => handleOptionClick(option.value)}
              >
                <span>{option.label}</span>
                {value === option.value && (
                  <Check className="h-4 w-4 text-blue-700" />
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default DynamicSelect;
