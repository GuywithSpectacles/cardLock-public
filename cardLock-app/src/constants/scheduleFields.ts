import type { FieldOption } from "./transactionReportTabFields";

export interface ScheduleFieldConfig {
  name: string;
  label: string;
  type: "text" | "select" | "email";
  required: boolean;
  options?: FieldOption[];
  placeholder?: string;
  helperText?: string;
}

export interface ScheduleOption {
  value: "daily" | "weekly" | "biweekly" | "quarterly" | "yearly" | "monthly";
  label: string;
  fields: ScheduleFieldConfig[];
}

export const scheduleJobOptions: ScheduleOption[] = [
  {
    value: "daily",
    label: "Daily",
    fields: [
      {
        name: "dailyTime",
        label: "Time",
        type: "text",
        required: true,
        placeholder: "0",
      },
    ],
  },
  {
    value: "weekly",
    label: "Weekly",
    fields: [
      {
        name: "weeklyDay",
        label: "Day",
        type: "select",
        required: true,
        options: [
          { value: "sunday", label: "Sunday" },
          { value: "monday", label: "Monday" },
          { value: "tuesday", label: "Tuesday" },
          { value: "wednesday", label: "Wednesday" },
          { value: "thursday", label: "Thursday" },
          { value: "friday", label: "Friday" },
          { value: "saturday", label: "Saturday" },
        ],
      },
    ],
  },
  {
    value: "biweekly",
    label: "BiWeekly",
    fields: [
      {
        name: "biweeklyDay",
        label: "Day",
        type: "select",
        required: true,
        options: [
          { value: "sunday", label: "Sunday" },
          { value: "monday", label: "Monday" },
          { value: "tuesday", label: "Tuesday" },
          { value: "wednesday", label: "Wednesday" },
          { value: "thursday", label: "Thursday" },
          { value: "friday", label: "Friday" },
          { value: "saturday", label: "Saturday" },
        ],
      },
    ],
  },
  {
    value: "monthly",
    label: "Monthly",
    fields: [
      {
        name: "monthly",
        label: "Month",
        type: "select",
        required: true,
        options: [
          { value: "1", label: "January" },
          { value: "2", label: "February" },
          { value: "3", label: "March" },
          { value: "4", label: "April" },
          { value: "5", label: "May" },
          { value: "6", label: "June" },
          { value: "7", label: "July" },
          { value: "8", label: "August" },
          { value: "9", label: "September" },
          { value: "10", label: "October" },
          { value: "11", label: "November" },
          { value: "12", label: "December" },
        ],
      },
    ],
  },
  {
    value: "quarterly",
    label: "Quarterly",
    fields: [
      {
        name: "quarterlyMonth",
        label: "Month",
        type: "select",
        required: true,
        options: [
          { value: "1", label: "January" },
          { value: "2", label: "February" },
          { value: "3", label: "March" },
          { value: "4", label: "April" },
          { value: "5", label: "May" },
          { value: "6", label: "June" },
          { value: "7", label: "July" },
          { value: "8", label: "August" },
          { value: "9", label: "September" },
          { value: "10", label: "October" },
          { value: "11", label: "November" },
          { value: "12", label: "December" },
        ],
      },
      {
        name: "quarterlyDay",
        label: "Day",
        type: "select",
        required: true,
        options: Array.from({ length: 31 }, (_, i) => ({
          value: String(i + 1),
          label: String(i + 1),
        })),
      },
    ],
  },

  {
    value: "yearly",
    label: "Yearly",
    fields: [
      {
        name: "yearlyMonth",
        label: "Month",
        type: "select",
        required: true,
        options: [
          { value: "1", label: "January" },
          { value: "2", label: "February" },
          { value: "3", label: "March" },
          { value: "4", label: "April" },
          { value: "5", label: "May" },
          { value: "6", label: "June" },
          { value: "7", label: "July" },
          { value: "8", label: "August" },
          { value: "9", label: "September" },
          { value: "10", label: "October" },
          { value: "11", label: "November" },
          { value: "12", label: "December" },
        ],
      },
      {
        name: "yearlyDay",
        label: "Day",
        type: "select",
        required: true,
        options: Array.from({ length: 31 }, (_, i) => ({
          value: String(i + 1),
          label: String(i + 1),
        })),
      },
    ],
  },
];

export const emailAddressField: ScheduleFieldConfig = {
  name: "emailAddress",
  label: "Email Address",
  type: "email",
  required: false,
  placeholder: "Michael@signaturefueldistributer.com",
};
