export const savedReports = [
  {
    reportType: "one-time",
    reportName: "fuel_usage_summary",
    exportFormat: "csv",
    dateRange: {
      startDate: "2025-09-01",
      endDate: "2025-09-30",
    },
    matchBy: {
      odometer: {
        odometerMin: "100",
        odometerMax: "500",
      },
      unit: {
        unitList: "unit1",
      },
      cardHolder: {
        cardHolderList: "john_doe",
      },
      driverId: {
        driverIdList: "driver_004",
      },
      funding: {
        fundingType: "credit",
      },
    },
    displayFeatures: {
      showEntireCardNumber: false,
      showOnlyNegativeAmounts: false,
      currency: "usd",
    },
    user: {
      id: "6e32899b-5562-44c7-af47-ea49519014a3",
      email: "zubairzahid228@gmail.com",
      name: "Walker Wheeler2",
    },
  },
  {
    reportType: "one-time",
    reportName: "driver_performance_q3",
    exportFormat: "pdf",
    dateRange: {
      startDate: "2025-07-15",
      endDate: "2025-08-15",
    },
    matchBy: {
      odometer: {
        odometerMin: "0",
        odometerMax: "200",
      },
      unit: {
        unitList: "unit 1",
      },
      cardHolder: {
        cardHolderList: "John Doe",
      },
      driverId: {
        driverIdList: "driver_011",
      },
      funding: {
        fundingType: "direct_bill",
      },
    },
    displayFeatures: {
      showEntireCardNumber: false,
      showOnlyNegativeAmounts: false,
      currency: "cad",
    },
    user: {
      id: "6e32899b-5562-44c7-af47-ea49519014a3",
      email: "zubairzahid228@gmail.com",
      name: "Walker Wheeler2",
    },
  },
  {
    reportType: "one-time",
    reportName: "monthly_sales_analysis",
    exportFormat: "xlsx",
    dateRange: {
      startDate: "2025-10-01",
      endDate: "2025-10-31",
    },
    matchBy: {
      odometer: {
        odometerMin: "50",
        odometerMax: "400",
      },
      unit: {
        unitList: "unit_10",
      },
      cardHolder: {
        cardHolderList: "emma_watson",
      },
      driverId: {
        driverIdList: "driver_007",
      },
      funding: {
        fundingType: "prepaid",
      },
    },
    displayFeatures: {
      showEntireCardNumber: false,
      showOnlyNegativeAmounts: false,
      currency: "usd",
    },
    user: {
      id: "6e32899b-5562-44c7-af47-ea49519014a3",
      email: "zubairzahid228@gmail.com",
      name: "Walker Wheeler2",
    },
  },
  {
    reportType: "scheduled",
    reportName: "fuel_consumption_q2",
    exportFormat: "csv",
    dateRange: {
      startDate: "2025-04-01",
      endDate: "2025-06-30",
    },
    matchBy: {
      odometer: {
        odometerMin: "100",
        odometerMax: "500",
      },
      unit: {
        unitList: "unit_5",
      },
      cardHolder: {
        cardHolderList: "alice_smith",
      },
      driverId: {
        driverIdList: "driver_004",
      },
      funding: {
        fundingType: "credit",
      },
    },
    displayFeatures: {
      showEntireCardNumber: false,
      showOnlyNegativeAmounts: false,
    },
    user: {
      id: "6e32899b-5562-44c7-af47-ea49519014a3",
      email: "zubairzahid228@gmail.com",
      name: "Walker Wheeler2",
    },
    schedule: {
      enabled: true,
      type: "monthly",
      emailAddress: "zebihaider123@gmail.com",
      includeEmail: "yes",
      frequency: {
        monthly: {
          day: "5",
        },
      },
    },
  },
  {
    reportType: "scheduled",
    reportName: "driver_activity_report",
    exportFormat: "pdf",
    dateRange: {
      startDate: "2025-01-01",
      endDate: "2025-03-31",
    },
    matchBy: {
      odometer: {
        odometerMin: "0",
        odometerMax: "250",
      },
      unit: {
        unitList: "unit_8",
      },
      cardHolder: {
        cardHolderList: "michael_lee",
      },
      driverId: {
        driverIdList: "driver_011",
      },
      funding: {
        fundingType: "direct_bill",
      },
    },
    displayFeatures: {
      showEntireCardNumber: false,
      showOnlyNegativeAmounts: false,
    },
    user: {
      id: "6e32899b-5562-44c7-af47-ea49519014a3",
      email: "zubairzahid228@gmail.com",
      name: "Walker Wheeler2",
    },
    schedule: {
      enabled: true,
      type: "weekly",
      emailAddress: "zebihaider123@gmail.com",
      includeEmail: "no",
      frequency: {
        weekly: {
          dayOfWeek: "monday",
        },
      },
    },
  },
  {
    reportType: "scheduled",
    reportName: "quarterly_financial_summary",
    exportFormat: "xlsx",
    dateRange: {
      startDate: "2025-07-01",
      endDate: "2025-09-30",
    },
    matchBy: {
      odometer: {
        odometerMin: "50",
        odometerMax: "400",
      },
      unit: {
        unitList: "unit_10",
      },
      cardHolder: {
        cardHolderList: "emma_watson",
      },
      driverId: {
        driverIdList: "driver_007",
      },
      funding: {
        fundingType: "prepaid",
      },
    },
    displayFeatures: {
      showEntireCardNumber: false,
      showOnlyNegativeAmounts: false,
    },
    user: {
      id: "6e32899b-5562-44c7-af47-ea49519014a3",
      email: "zubairzahid228@gmail.com",
      name: "Walker Wheeler2",
    },
    schedule: {
      enabled: true,
      type: "quarterly",
      emailAddress: "zebihaider123@gmail.com",
      includeEmail: "yes",
      frequency: {
        quarterly: {
          month: "9",
          day: "30",
        },
      },
    },
  },
];
