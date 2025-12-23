import * as XLSX from "xlsx";

export interface CardStatusImmediateResponse {
  success: boolean;
  data: Record<string, unknown>[];
  count: number;
  columns: string[];
  message?: string;
  metadata?: Record<string, unknown>;
}

export const generateCardListReportExcel = (
  responseData: CardStatusImmediateResponse
): boolean => {
  try {
    const wb = XLSX.utils.book_new();

    const { metadata = {}, data = [], count, columns = [] } = responseData;

    // Build header section dynamically from metadata
    const headerData: unknown[][] = [["Card List Report"], []];

    // Add metadata rows dynamically
    const metadataKeys = Object.keys(metadata);
    if (metadataKeys.length > 0) {
      // Split metadata into pairs for two-column layout
      for (let i = 0; i < metadataKeys.length; i += 2) {
        const key1 = metadataKeys[i];
        const key2 = metadataKeys[i + 1];

        const row = [
          `${key1.charAt(0).toUpperCase() + key1.slice(1)}:`,
          metadata[key1] || "",
          "",
        ];

        if (key2) {
          row.push(
            `${key2.charAt(0).toUpperCase() + key2.slice(1)}:`,
            metadata[key2] || ""
          );
        }

        headerData.push(row);
      }
    }

    // Add total records
    headerData.push(["Total Records:", count || 0]);
    headerData.push([]);

    // Add column headers from response
    headerData.push(columns);

    // Map data rows - completely dynamic based on columns
    const rowData = data.map((record: Record<string, unknown>) => {
      return columns.map((column: string) => {
        // Convert column display name to camelCase property name
        const propertyName = column
          .split(/[\s#]+/)
          .map((word, index) => {
            word = word.toLowerCase();
            if (index === 0) return word;
            return word.charAt(0).toUpperCase() + word.slice(1);
          })
          .join("");

        // Try both the converted property name and original column name
        return (
          (record as Record<string, unknown>)[propertyName] ??
          (record as Record<string, unknown>)[column] ??
          ""
        );
      });
    });

    const wsData = [...headerData, ...rowData];

    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // Dynamic column widths based on columns
    ws["!cols"] = columns.map(() => ({ wch: 15 }));

    XLSX.utils.book_append_sheet(wb, ws, "Card List");

    const fileName = `Card_List_Report_${
      new Date().toISOString().split("T")[0]
    }.xlsx`;

    XLSX.writeFile(wb, fileName);

    return true;
  } catch (err) {
    console.error("Error generating Card List Excel:", err);
    return false;
  }
};
