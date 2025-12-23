export type FixedCardRecord = Record<string, string | number | null>;

export interface FixedCardImmediateResponse {
  success: boolean;
  data: FixedCardRecord[];
  count: number;
  columns: string[];
  message: string;
}

/**
 * Converts a camelCase or snake_case string to Title Case with spaces
 * Example: "cardNumber" -> "Card Number", "total_amount" -> "Total Amount"
 */
const formatColumnName = (column: string): string => {
  return (
    column
      // Handle camelCase: insert space before capital letters
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      // Handle snake_case: replace underscores with spaces
      .replace(/_/g, " ")
      // Capitalize first letter of each word
      .replace(/\b\w/g, (char) => char.toUpperCase())
      // Handle common abbreviations
      .replace(/\bId\b/g, "ID")
      .replace(/\bPpu\b/g, "PPU")
      .replace(/\bGst\b/g, "GST")
      .replace(/\bHst\b/g, "HST")
      .replace(/\bFnt\b/g, "FNT")
      .replace(/\bPos\b/g, "POS")
      .replace(/\bFet\b/g, "FET")
      .replace(/\bPft\b/g, "PFT")
  );
};

/**
 * Formats a value for CSV output with proper type handling
 */
const formatValue = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  const strValue = String(value);

  // Check if it's a number and format accordingly
  if (typeof value === "number") {
    // Format decimal numbers to 2 decimal places for currency/amounts
    if (!Number.isInteger(value)) {
      return value.toFixed(2);
    }
    return strValue;
  }

  // Format dates if they match ISO format
  if (/^\d{4}-\d{2}-\d{2}/.test(strValue)) {
    try {
      const date = new Date(strValue);
      if (!isNaN(date.getTime())) {
        return date.toLocaleDateString("en-US", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        });
      }
    } catch {
      // If date parsing fails, continue with original value
    }
  }

  return strValue;
};

/**
 * Escapes special characters in CSV values
 */
const escapeCSVValue = (value: string): string => {
  // If value contains comma, newline, or quote, wrap in quotes and escape internal quotes
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
};

/**
 * Generates a beautifully formatted CSV file with proper headers and formatting
 */
export const generateFixedCardCSV = (
  response: FixedCardImmediateResponse
): boolean => {
  try {
    const { columns, data, count } = response;

    if (!columns || columns.length === 0) {
      console.error("No columns defined in response");
      return false;
    }

    // if (!data || data.length === 0) {
    //   console.warn("No data to export");
    //   return false;
    // }

    // Create CSV with metadata header
    const today = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    let csv = `Fixed Card Report\n`;
    csv += `Generated: ${today}\n`;
    csv += `Total Records: ${count}\n`;
    csv += `\n`; // Empty line separator

    // Format and add column headers
    const formattedHeaders = columns.map(formatColumnName);
    csv += formattedHeaders.map(escapeCSVValue).join(",") + "\n";

    // Add data rows with proper formatting
    data.forEach((row) => {
      const rowValues = columns.map((col) => {
        const rawValue = row[col];
        const formattedValue = formatValue(rawValue);
        return escapeCSVValue(formattedValue);
      });

      csv += rowValues.join(",") + "\n";
    });

    // Add summary footer
    csv += `\n`;
    csv += `End of Report,Total Records: ${count}\n`;

    // Create and download file with descriptive filename
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .split("T")[0];
    const filename = `Fixed_Card_Report_${timestamp}_${count}_Records.csv`;

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.style.display = "none";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Clean up
    setTimeout(() => URL.revokeObjectURL(url), 100);

    return true;
  } catch (err) {
    console.error("CSV Generation Error:", err);
    return false;
  }
};
