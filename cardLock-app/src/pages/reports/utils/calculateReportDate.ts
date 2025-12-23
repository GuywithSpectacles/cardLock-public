/**
 * Calculate start and end dates based on schedule type
 */

interface DateRange {
  startDate: string;
  endDate: string;
}

interface ScheduleConfig {
  selectedScheduleType:
    | "daily"
    | "weekly"
    | "biweekly"
    | "monthly"
    | "quarterly"
    | "yearly"
    | "";
  dailyTime?: string;
  weeklyDay?: string;
  biweeklyDay?: string;
  monthly?: string;
  quarterlyMonth?: string;
  quarterlyDay?: string;
  yearlyMonth?: string;
  yearlyDay?: string;
}

/**
 * Format date to YYYY-MM-DD
 */
const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/**
 * Get day of week number (0 = Sunday, 1 = Monday, etc.)
 */
const getDayOfWeekNumber = (dayName: string): number => {
  const days: Record<string, number> = {
    sunday: 0,
    monday: 1,
    tuesday: 2,
    wednesday: 3,
    thursday: 4,
    friday: 5,
    saturday: 6,
  };
  return days[dayName.toLowerCase()] ?? 0;
};

/**
 * Calculate date range for scheduled reports
 */
export const calculateScheduledDateRange = (
  config: ScheduleConfig
): DateRange => {
  const today = new Date();
  const currentDate = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  let startDate: Date;
  let endDate: Date = new Date(currentDate);

  switch (config.selectedScheduleType) {
    case "daily":
      // For daily reports: previous day
      startDate = new Date(currentDate);
      startDate.setDate(startDate.getDate() - 1);
      endDate = new Date(startDate);
      break;

    case "weekly":
      // For weekly reports: last 7 days ending on the selected day
      const selectedDay = getDayOfWeekNumber(config.weeklyDay || "monday");
      const currentDay = currentDate.getDay();

      // Calculate days back to the selected day
      let daysBack = currentDay - selectedDay;
      if (daysBack <= 0) daysBack += 7;

      endDate = new Date(currentDate);
      endDate.setDate(endDate.getDate() - daysBack);

      startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 6);
      break;

    case "biweekly":
      // For biweekly reports: last 14 days ending on the selected day
      const biweeklyDay = getDayOfWeekNumber(config.biweeklyDay || "monday");
      const currentDayBi = currentDate.getDay();

      let daysBackBi = currentDayBi - biweeklyDay;
      if (daysBackBi <= 0) daysBackBi += 14;

      endDate = new Date(currentDate);
      endDate.setDate(endDate.getDate() - daysBackBi);

      startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 13);
      break;

    case "monthly":
      // For monthly reports: previous month (1st to last day)
      const monthDay = parseInt(config.monthly || "1", 10);

      endDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0); // Last day of previous month
      startDate = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() - 1,
        monthDay
      );

      // Adjust if we're in the first month
      if (startDate > endDate) {
        startDate = new Date(
          currentDate.getFullYear(),
          currentDate.getMonth() - 1,
          1
        );
      }
      break;

    case "quarterly":
      // For quarterly reports: previous quarter based on selected start month/day
      const qMonth = parseInt(config.quarterlyMonth || "1", 10);
      const qDay = parseInt(config.quarterlyDay || "1", 10);

      // Calculate the quarter start month
      const currentMonth = currentDate.getMonth() + 1;
      let quarterStartMonth = qMonth;

      // Find the most recent past quarter start
      while (
        quarterStartMonth > currentMonth ||
        (quarterStartMonth === currentMonth && qDay > currentDate.getDate())
      ) {
        quarterStartMonth -= 3;
        if (quarterStartMonth < 1) {
          quarterStartMonth += 12;
        }
      }

      startDate = new Date(
        currentDate.getFullYear(),
        quarterStartMonth - 1,
        qDay
      );

      // If start date is in the future, go back one year
      if (startDate > currentDate) {
        startDate.setFullYear(startDate.getFullYear() - 1);
      }

      endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + 3);
      endDate.setDate(endDate.getDate() - 1);
      break;

    case "yearly":
      // For yearly reports: previous year based on selected start month/day
      const yMonth = parseInt(config.yearlyMonth || "1", 10);
      const yDay = parseInt(config.yearlyDay || "1", 10);

      endDate = new Date(currentDate.getFullYear(), yMonth - 1, yDay);
      endDate.setDate(endDate.getDate() - 1);

      startDate = new Date(endDate);
      startDate.setFullYear(startDate.getFullYear() - 1);
      startDate.setDate(startDate.getDate() + 1);

      // If end date is in the future, go back one year
      if (endDate > currentDate) {
        endDate.setFullYear(endDate.getFullYear() - 1);
        startDate.setFullYear(startDate.getFullYear() - 1);
      }
      break;

    default:
      // Default to last 30 days
      startDate = new Date(currentDate);
      startDate.setDate(startDate.getDate() - 30);
      endDate = new Date(currentDate);
      break;
  }

  return {
    startDate: formatDate(startDate),
    endDate: formatDate(endDate),
  };
};

/**
 * Get date range for the report based on report type
 */
export const getReportDateRange = (
  scheduleReport: "yes" | "no",
  manualStartDate?: string,
  manualEndDate?: string,
  scheduleConfig?: ScheduleConfig
): DateRange => {
  // For one-time reports, use manually entered dates
  if (scheduleReport === "no") {
    return {
      startDate: manualStartDate || "",
      endDate: manualEndDate || "",
    };
  }

  // For scheduled reports, calculate dates based on schedule type
  if (scheduleConfig) {
    return calculateScheduledDateRange(scheduleConfig);
  }

  // Fallback to empty dates
  return {
    startDate: "",
    endDate: "",
  };
};

export default getReportDateRange;
