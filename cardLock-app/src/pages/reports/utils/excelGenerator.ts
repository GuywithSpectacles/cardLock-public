import * as XLSX from "xlsx";
import type {
  CanadianReportImmediateResponse,
  DealerTransactionImmediateResponse,
} from "../hooks/useReportQueries";

export const generateDealerTransactionExcel = (
  responseData: DealerTransactionImmediateResponse
): boolean => {
  try {
    const wb = XLSX.utils.book_new();

    const headerData = [
      ["Dealer Transaction Report"],
      [],
      [
        "Start Date:",
        responseData.metadata.startDate,
        "",
        "End Date:",
        responseData.metadata.endDate,
      ],
      [
        "View Format:",
        responseData.metadata.viewFormat,
        "",
        "Total Records:",
        responseData.count,
      ],
      [
        "Currency:",
        responseData.filters.currency || "N/A",
        "",
        "Sort By:",
        responseData.filters.sortBy || "N/A",
      ],
      [],
      [
        "Card Number",
        "Ticket Number",
        "Unit",
        "Product Code",
        "Contract ID",
        "POS Date",
        "Odometer",
        "Address",
        "Quantity",
        "Base PPU",
        "FET Rate",
        "PFT Rate",
        "Net PPU",
        "GST/HST/FNT",
        "Net Amount",
        "Location Number",
        "Transaction Date",
        "City",
        "Province",
        "Account Number",
        "Customer Field",
        "POS Time",
        "Policy",
        "Policy Description",
      ],
    ];

    const transactionData = responseData.data.map((record) => [
      record.cardNumber,
      record.ticketNumber,
      record.unit,
      record.productCode,
      record.contractId,
      record.posDate,
      record.odometer,
      record.address,
      Number(record.quantity).toFixed(2),
      Number(record.basePPU).toFixed(4),
      Number(record.fetRate).toFixed(4),
      Number(record.pftRate).toFixed(4),
      Number(record.netPPU).toFixed(4),
      Number(record.gstHstFnt).toFixed(2),
      Number(record.netAmount).toFixed(2),
      record.locationNumber,
      record.transactionDate,
      record.city,
      record.province,
      record.accountNumber,
      record.customerField,
      record.posTime,
      record.policy,
      record.policyDescription,
    ]);

    const wsData = [...headerData, ...transactionData];

    const ws = XLSX.utils.aoa_to_sheet(wsData);

    ws["!cols"] = [
      { wch: 20 },
      { wch: 15 },
      { wch: 10 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 30 },
      { wch: 10 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 12 },
      { wch: 18 },
      { wch: 20 },
      { wch: 10 },
      { wch: 10 },
      { wch: 20 },
    ];

    XLSX.utils.book_append_sheet(wb, ws, "Dealer Transactions");

    const fileName = `Dealer_Transaction_Report_${new Date().toISOString().split("T")[0]}.xlsx`;

    XLSX.writeFile(wb, fileName);

    return true;
  } catch (error) {
    console.error("Error generating Excel file:", error);
    return false;
  }
};

export const generateCanadianReportExcel = (
  responseData: CanadianReportImmediateResponse
): boolean => {
  try {
    const wb = XLSX.utils.book_new();

    const headerData = [
      ["Inclusive Canadian Fuel Tax Report"],
      [],
      [
        "Carrier Name:",
        responseData.data.carrierName || "",
        "",
        "End Date:",
        responseData.data.endDate
          ? new Date(responseData.data.endDate).toLocaleDateString()
          : "",
      ],
      [
        "Start Date:",
        responseData.data.startDate
          ? new Date(responseData.data.startDate).toLocaleDateString()
          : "",
        "",
        "Contract ID:",
        responseData.data.contractId || "",
      ],
      [
        "Fuel Type:",
        responseData.data.fuelType || "",
        "",
        "Currency:",
        responseData.data.currency || "",
      ],
      [
        "Carrier ID:",
        responseData.data.carrierId || "",
        "",
        "State:",
        responseData.data.state || "",
      ],
      ["Total Records:", responseData.data.totalRecords || 0],
      [],
      [
        "Unit",
        "Location Name",
        "City",
        "State/Province",
        "Invoice",
        "Card Number",
        "Post Date",
        "Tran Date",
        "Product",
        "PPU",
        "Volume",
        "Amount",
        "Total Excise",
        "Prov Sls",
        "Prov Rd",
        "GST/HST/FNT",
        "PCT",
        "VTT",
        "CAP",
        "PST",
        "FTR",
      ],
    ];

    const transactionData: (string | number)[][] = [];

    if (responseData.data.byState && Array.isArray(responseData.data.byState)) {
      responseData.data.byState.forEach((stateData) => {
        if (stateData.transactions && Array.isArray(stateData.transactions)) {
          stateData.transactions.forEach((transaction) => {
            transactionData.push([
              transaction.unit || "",
              transaction.locationName || "",
              transaction.city || "",
              transaction.state || "",
              transaction.invoice || "",
              transaction.cardNumber || "",
              transaction.postDate || "",
              transaction.tranDate || "",
              transaction.product || "",
              transaction.ppu ? Number(transaction.ppu).toFixed(4) : "0.0000",
              transaction.volume
                ? Number(transaction.volume).toFixed(2)
                : "0.00",
              transaction.amount
                ? Number(transaction.amount).toFixed(2)
                : "0.00",
              transaction.totalExcise
                ? Number(transaction.totalExcise).toFixed(2)
                : "0.00",
              transaction.provSls
                ? Number(transaction.provSls).toFixed(2)
                : "0.00",
              transaction.provRd
                ? Number(transaction.provRd).toFixed(2)
                : "0.00",
              transaction.gstHstFnt
                ? Number(transaction.gstHstFnt).toFixed(2)
                : "0.00",
              transaction.pct ? Number(transaction.pct).toFixed(2) : "0.00",
              transaction.vtt ? Number(transaction.vtt).toFixed(2) : "0.00",
              transaction.cap ? Number(transaction.cap).toFixed(2) : "0.00",
              transaction.pst ? Number(transaction.pst).toFixed(2) : "0.00",
              transaction.ftr ? Number(transaction.ftr).toFixed(2) : "0.00",
            ]);
          });

          if (stateData.totals) {
            transactionData.push([
              "",
              "",
              "",
              `${stateData.state} Totals:`,
              "",
              "",
              "",
              "",
              "",
              "",
              stateData.totals.volume
                ? Number(stateData.totals.volume).toFixed(2)
                : "0.00",
              stateData.totals.amount
                ? Number(stateData.totals.amount).toFixed(2)
                : "0.00",
              stateData.totals.totalExcise
                ? Number(stateData.totals.totalExcise).toFixed(2)
                : "0.00",
              stateData.totals.provSls
                ? Number(stateData.totals.provSls).toFixed(2)
                : "0.00",
              stateData.totals.provRd
                ? Number(stateData.totals.provRd).toFixed(2)
                : "0.00",
              stateData.totals.gstHstFnt
                ? Number(stateData.totals.gstHstFnt).toFixed(2)
                : "0.00",
              stateData.totals.pct
                ? Number(stateData.totals.pct).toFixed(2)
                : "0.00",
              stateData.totals.vtt
                ? Number(stateData.totals.vtt).toFixed(2)
                : "0.00",
              stateData.totals.cap
                ? Number(stateData.totals.cap).toFixed(2)
                : "0.00",
              stateData.totals.pst
                ? Number(stateData.totals.pst).toFixed(2)
                : "0.00",
              stateData.totals.ftr
                ? Number(stateData.totals.ftr).toFixed(2)
                : "0.00",
            ]);
            transactionData.push([]);
          }
        }
      });
    }

    if (responseData.data.grandTotals) {
      transactionData.push([
        "",
        "",
        "",
        "Grand Totals:",
        "",
        "",
        "",
        "",
        "",
        "",
        responseData.data.grandTotals.volume
          ? Number(responseData.data.grandTotals.volume).toFixed(2)
          : "0.00",
        responseData.data.grandTotals.amount
          ? Number(responseData.data.grandTotals.amount).toFixed(2)
          : "0.00",
        responseData.data.grandTotals.totalExcise
          ? Number(responseData.data.grandTotals.totalExcise).toFixed(2)
          : "0.00",
        responseData.data.grandTotals.provSls
          ? Number(responseData.data.grandTotals.provSls).toFixed(2)
          : "0.00",
        responseData.data.grandTotals.provRd
          ? Number(responseData.data.grandTotals.provRd).toFixed(2)
          : "0.00",
        responseData.data.grandTotals.gstHstFnt
          ? Number(responseData.data.grandTotals.gstHstFnt).toFixed(2)
          : "0.00",
        responseData.data.grandTotals.pct
          ? Number(responseData.data.grandTotals.pct).toFixed(2)
          : "0.00",
        responseData.data.grandTotals.vtt
          ? Number(responseData.data.grandTotals.vtt).toFixed(2)
          : "0.00",
        responseData.data.grandTotals.cap
          ? Number(responseData.data.grandTotals.cap).toFixed(2)
          : "0.00",
        responseData.data.grandTotals.pst
          ? Number(responseData.data.grandTotals.pst).toFixed(2)
          : "0.00",
        responseData.data.grandTotals.ftr
          ? Number(responseData.data.grandTotals.ftr).toFixed(2)
          : "0.00",
      ]);
    }

    const wsData = [...headerData, ...transactionData];

    const ws = XLSX.utils.aoa_to_sheet(wsData);

    ws["!cols"] = [
      { wch: 10 },
      { wch: 20 },
      { wch: 15 },
      { wch: 15 },
      { wch: 12 },
      { wch: 20 },
      { wch: 12 },
      { wch: 12 },
      { wch: 10 },
      { wch: 12 },
      { wch: 10 },
      { wch: 10 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 10 },
      { wch: 10 },
      { wch: 10 },
      { wch: 10 },
      { wch: 10 },
    ];

    XLSX.utils.book_append_sheet(wb, ws, "Canadian Fuel Tax");

    const fileName = `Canadian_Fuel_Tax_Report_${responseData.data.carrierId || "Report"}_${new Date().toISOString().split("T")[0]}.xlsx`;

    XLSX.writeFile(wb, fileName);

    return true;
  } catch (error) {
    console.error("Error generating Excel file:", error);
    return false;
  }
};
