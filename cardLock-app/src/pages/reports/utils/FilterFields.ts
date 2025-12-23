import type { FieldConfig } from "../../../types/FormReportTypes";

export const filterTransactionFields = (
  fields: FieldConfig[] | undefined,
  scheduleReport: "yes" | "no"
): FieldConfig[] => {
  if (!fields || fields.length === 0) return []; // ✅ Guard against undefined or empty arrays

  if (scheduleReport === "yes") {
    return fields.filter(
      (field) => field.name !== "startDate" && field.name !== "endDate"
    );
  }

  return fields;
};
