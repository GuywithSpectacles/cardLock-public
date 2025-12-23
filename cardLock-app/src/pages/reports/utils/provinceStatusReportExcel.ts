import * as XLSX from "xlsx";

export interface StateProvinceVolume {
  stateProvince: string;
  volume: number;
  amount: number;
  currency: string;
  unitMeasure: string;
}

export interface VolumeReportData {
  carrier: string;
  contractId: number;
  carrierId: string;
  startDate: string;
  endDate: string;
  fuelType: string;
  totalRecords: number;
  byStateProvince: StateProvinceVolume[];
  totals: {
    volume: number;
    amount: number;
  };
  generatedAt: string;
}

export interface VolumeReportImmediateResponse {
  success: boolean;
  data: VolumeReportData;
  metadata: {
    startDate: string;
    endDate: string;
    viewFormat: string;
  };
}

export const generateVolumeReportExcel = (
  responseData: VolumeReportImmediateResponse
): boolean => {
  try {
    const wb = XLSX.utils.book_new();

    const { metadata, data } = responseData;

    const headerData = [
      ["Fuel Volume Report by State/Province"],
      [],
      [
        "Carrier Name:",
        data?.carrier || "",
        "",
        "Carrier ID:",
        data?.carrierId || "",
      ],
      [
        "Contract ID:",
        data?.contractId || "",
        "",
        "Fuel Type:",
        data?.fuelType || "",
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
      [
        "Generated At:",
        data?.generatedAt ? new Date(data.generatedAt).toLocaleString() : "",
      ],
      [],
      ["State/Province", "Volume", "Amount", "Currency", "Unit of Measure"],
    ];

    // Map state/province data
    const rowData = (data?.byStateProvince || []).map(
      (record: StateProvinceVolume) => [
        record.stateProvince || "",
        record.volume || 0,
        record.amount || 0,
        record.currency || "",
        record.unitMeasure || "",
      ]
    );

    // Add totals row
    const totalsRow = [
      "TOTAL",
      data?.totals?.volume || 0,
      data?.totals?.amount || 0,
      "",
      "",
    ];

    const wsData = [...headerData, ...rowData, [], totalsRow];

    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // Auto column widths
    ws["!cols"] = [
      { wch: 18 }, // State/Province
      { wch: 15 }, // Volume
      { wch: 15 }, // Amount
      { wch: 12 }, // Currency
      { wch: 18 }, // Unit of Measure
    ];

    // Apply bold formatting to totals row (optional - requires additional styling)

    XLSX.utils.book_append_sheet(wb, ws, "Volume by State");

    const fileName = `Volume_Report_${
      new Date().toISOString().split("T")[0]
    }.xlsx`;

    XLSX.writeFile(wb, fileName);

    return true;
  } catch (err) {
    console.error("Error generating Volume Report Excel:", err);
    return false;
  }
};
