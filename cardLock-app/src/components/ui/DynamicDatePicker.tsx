import React, { useState, useRef, useEffect } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

interface DynamicDatePickerProps {
  name: string;
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
  minDate?: string;
  maxDate?: string;
}

const DynamicDatePicker: React.FC<DynamicDatePickerProps> = ({
  value,
  onChange,
  placeholder = "Select date",
  disabled = false,
  error = "",
  minDate,
  maxDate,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const pickerRef = useRef<HTMLDivElement>(null);

  const selectedDate = value ? new Date(value + "T00:00:00") : null;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        pickerRef.current &&
        !pickerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Only update currentMonth when picker opens with a selected date
  useEffect(() => {
    if (selectedDate && isOpen) {
      setCurrentMonth(
        new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
      );
    }
  }, [isOpen]); // Removed selectedDate from dependencies to prevent loop

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  };

  const formatDateValue = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const handleDateClick = (date: Date) => {
    onChange(formatDateValue(date));
    setIsOpen(false);
  };

  const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    e.stopPropagation();
    const year = parseInt(e.target.value);
    setCurrentMonth(new Date(year, currentMonth.getMonth(), 1));
  };

  const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    e.stopPropagation();
    const month = parseInt(e.target.value);
    setCurrentMonth(new Date(currentMonth.getFullYear(), month, 1));
  };

  const navigateMonth = (direction: "prev" | "next", e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentMonth((prev) => {
      const newMonth = new Date(prev);
      if (direction === "prev") {
        newMonth.setMonth(prev.getMonth() - 1);
      } else {
        newMonth.setMonth(prev.getMonth() + 1);
      }
      return newMonth;
    });
  };

  const getDaysInMonth = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  };

  const isDateDisabled = (date: Date) => {
    if (!date) return false;
    const dateStr = formatDateValue(date);
    if (minDate && dateStr < minDate) return true;
    if (maxDate && dateStr > maxDate) return true;
    return false;
  };

  const isDateSelected = (date: Date) => {
    if (!date || !selectedDate) return false;
    return formatDateValue(date) === formatDateValue(selectedDate);
  };

  const isToday = (date: Date) => {
    if (!date) return false;
    const today = new Date();
    return formatDateValue(date) === formatDateValue(today);
  };

  // Generate year options (current year ± 50 years)
  const currentYear = new Date().getFullYear();
  const yearOptions = [];
  for (let i = currentYear - 50; i <= currentYear + 50; i++) {
    yearOptions.push(i);
  }

  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const dayNames = ["S", "M", "T", "W", "T", "F", "S"];

  return (
    <div className="relative" ref={pickerRef}>
      {/* Input Field */}
      <div
        className={`
          w-full px-3 py-2 border rounded-full text-sm cursor-pointer
          flex items-center justify-between
          ${error ? "border-red-300" : "border-gray-300"}
          ${
            disabled ? "opacity-50 cursor-not-allowed" : "hover:border-gray-400"
          }
          focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500
        `}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span className={selectedDate ? "text-gray-900" : "text-gray-500"}>
          {selectedDate ? formatDate(selectedDate) : placeholder}
        </span>
        <Calendar className="h-4 w-4 text-gray-400" />
      </div>

      {/* Error Message */}
      {error && <p className="text-xs text-red-600 mt-1">{error}</p>}

      {/* Calendar Dropdown */}
      {isOpen && !disabled && (
        <div className="absolute z-50 mt-1 bg-white border border-gray-200 rounded-md shadow-lg p-3 w-64">
          {/* Month/Year Selectors */}
          <div className="flex items-center justify-between mb-3 space-x-2">
            <button
              type="button"
              onClick={(e) => navigateMonth("prev", e)}
              className="p-1 hover:bg-gray-100 rounded"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex space-x-1">
              <select
                value={currentMonth.getMonth()}
                onChange={handleMonthChange}
                className="text-sm border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {monthNames.map((month, index) => (
                  <option key={index} value={index}>
                    {month}
                  </option>
                ))}
              </select>

              <select
                value={currentMonth.getFullYear()}
                onChange={handleYearChange}
                className="text-sm border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                {yearOptions.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={(e) => navigateMonth("next", e)}
              className="p-1 hover:bg-gray-100 rounded"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Day Headers */}
          <div className="grid grid-cols-7 mb-1">
            {dayNames.map((day, idx) => (
              <div
                key={idx}
                className="text-center text-xs text-gray-500 py-1 font-medium"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">
            {getDaysInMonth().map((date, index) => (
              <div
                key={index}
                className="aspect-square flex items-center justify-center"
              >
                {date && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDateClick(date);
                    }}
                    disabled={isDateDisabled(date)}
                    className={`
                      w-8 h-8 rounded text-sm font-medium transition-colors
                      ${
                        isDateSelected(date)
                          ? "bg-blue-600 text-white"
                          : isToday(date)
                            ? "bg-blue-100 text-blue-700 font-semibold"
                            : "hover:bg-gray-100 text-gray-700"
                      }
                      ${
                        isDateDisabled(date)
                          ? "opacity-25 cursor-not-allowed hover:bg-transparent"
                          : "cursor-pointer"
                      }
                    `}
                  >
                    {date.getDate()}
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Quick Actions */}
          <div className="flex justify-between mt-3 pt-2 border-t border-gray-100">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleDateClick(new Date());
              }}
              className="text-xs text-blue-600 hover:text-blue-700 font-medium"
            >
              Today
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
                setIsOpen(false);
              }}
              className="text-xs text-gray-500 hover:text-gray-700"
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DynamicDatePicker;
