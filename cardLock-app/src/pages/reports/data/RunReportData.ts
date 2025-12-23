// Hardcoded mock data for one report
export const runReportData = {
  reportId: "RPT-001",
  reportName: "Customer Financial Summary Report",
  columns: [
    // ----- Transactions -----
    {
      id: "col_001",
      name: "AR Number ENG",
      category: "Transactions",
      selected: true,
    },
    {
      id: "col_002",
      name: "Authorization Code",
      category: "Transactions",
      selected: true,
    },
    {
      id: "col_003",
      name: "Billing Currency",
      category: "Transactions",
      selected: false,
    },
    {
      id: "col_004",
      name: "Transaction Date",
      category: "Transactions",
      selected: false,
    },
    {
      id: "col_005",
      name: "Invoice Amount",
      category: "Transactions",
      selected: true,
    },

    // ----- Prompts -----
    { id: "col_006", name: "Billing ID", category: "Prompts", selected: true },
    { id: "col_007", name: "Class Code", category: "Prompts", selected: false },
    {
      id: "col_008",
      name: "Control Number",
      category: "Prompts",
      selected: true,
    },
    {
      id: "col_009",
      name: "Prompt Type",
      category: "Prompts",
      selected: false,
    },
    {
      id: "col_010",
      name: "Response Time",
      category: "Prompts",
      selected: false,
    },

    // ----- Taxes -----
    { id: "col_011", name: "CAP Amount", category: "Taxes", selected: true },
    { id: "col_012", name: "CAP Rate", category: "Taxes", selected: true },
    { id: "col_013", name: "VAT Amount", category: "Taxes", selected: false },
    {
      id: "col_014",
      name: "GST Percentage",
      category: "Taxes",
      selected: false,
    },
    {
      id: "col_015",
      name: "Withholding Tax",
      category: "Taxes",
      selected: true,
    },

    // ----- Location -----
    {
      id: "col_016",
      name: "Chain Description",
      category: "Location",
      selected: true,
    },
    { id: "col_017", name: "Chain ID", category: "Location", selected: false },
    { id: "col_018", name: "GST Tax ID", category: "Location", selected: true },
    {
      id: "col_019",
      name: "Branch Code",
      category: "Location",
      selected: false,
    },
    { id: "col_020", name: "Region", category: "Location", selected: true },

    // ----- Additional Columns -----
    {
      id: "col_021",
      name: "Customer Name",
      category: "Transactions",
      selected: true,
    },
    {
      id: "col_022",
      name: "Customer ID",
      category: "Transactions",
      selected: false,
    },
    {
      id: "col_023",
      name: "Payment Method",
      category: "Transactions",
      selected: true,
    },
    { id: "col_024", name: "Country", category: "Location", selected: false },
    {
      id: "col_025",
      name: "Invoice Status",
      category: "Transactions",
      selected: true,
    },
  ],
};
