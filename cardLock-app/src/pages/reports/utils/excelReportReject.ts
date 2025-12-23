import * as XLSX from "xlsx";
export interface RejectTransactionRecord {
  dateTime: string;
  cardNumber: string;
  invoice: string;
  locationId: string;
  locationName: string;
  locationCity: string;
  state: string;
  errorCode: number;
  errorDescription: string;
  unit: string;
  driverId: string;
  driverName: string;
  policy: number;
  policyName: string;
  carrierName: string;
  carrierId: string;
}

export interface RejectTransactionData {
  carrierName: string;
  carrierId: string;
  startDate: string;
  endDate: string;
  totalRecords: number;
  rejects: RejectTransactionRecord[];
}

export interface RejectTransactionImmediateResponse {
  success: boolean;
  data: RejectTransactionData;
  count: number;
  filters: Record<string, unknown>;
  metadata: {
    carrierName: string;
    carrierId: string;
    startDate: string;
    endDate: string;
  };
}
export const generateRejectReportExcel = (
  responseData: RejectTransactionImmediateResponse
): boolean => {
  try {
    const wb = XLSX.utils.book_new();

    const { metadata, data } = responseData;

    const headerData = [
      ["Reject Transactions Report"],
      [],
      [
        "Carrier Name:",
        metadata?.carrierName || "",
        "",
        "Carrier ID:",
        metadata?.carrierId || "",
      ],
      [
        "Start Date:",
        metadata?.startDate
          ? new Date(metadata.startDate).toLocaleDateString()
          : "",
        "",
        "End Date:",
        metadata?.endDate
          ? new Date(metadata.endDate).toLocaleDateString()
          : "",
      ],
      ["Total Records:", data?.totalRecords || 0],
      [],
      [
        "Date/Time",
        "Card Number",
        "Invoice",
        "Location ID",
        "Location Name",
        "City",
        "State",
        "Error Code",
        "Error Description",
        "Unit",
        "Driver ID",
        "Driver Name",
        "Policy",
        "Policy Name",
        "Carrier Name",
        "Carrier ID",
      ],
    ];

    const rowData = (data?.rejects || []).map((r: RejectTransactionRecord) => [
      r.dateTime || "",
      r.cardNumber || "",
      r.invoice || "",
      r.locationId || "",
      r.locationName || "",
      r.locationCity || "",
      r.state || "",
      r.errorCode || "",
      r.errorDescription || "",
      r.unit || "",
      r.driverId || "",
      r.driverName || "",
      r.policy || "",
      r.policyName || "",
      r.carrierName || "",
      r.carrierId || "",
    ]);

    const wsData = [...headerData, ...rowData];

    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // Auto column widths
    ws["!cols"] = [
      { wch: 20 }, // DateTime
      { wch: 20 }, // CardNumber
      { wch: 15 }, // Invoice
      { wch: 12 }, // LocationID
      { wch: 20 }, // LocationName
      { wch: 15 }, // City
      { wch: 10 }, // State
      { wch: 10 }, // ErrorCode
      { wch: 30 }, // ErrorDescription
      { wch: 10 }, // Unit
      { wch: 15 }, // DriverID
      { wch: 20 }, // DriverName
      { wch: 10 }, // Policy
      { wch: 20 }, // PolicyName
      { wch: 20 }, // CarrierName
      { wch: 12 }, // CarrierID
    ];

    XLSX.utils.book_append_sheet(wb, ws, "Rejects");

    const fileName = `Reject_Report_${
      new Date().toISOString().split("T")[0]
    }.xlsx`;

    XLSX.writeFile(wb, fileName);

    return true;
  } catch (err) {
    console.error("Error generating Rejects Excel:", err);
    return false;
  }
};
