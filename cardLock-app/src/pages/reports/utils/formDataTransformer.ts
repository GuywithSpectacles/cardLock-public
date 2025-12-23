// import type { FormData } from "../../../types/FormReportTypes";
// import type { NestedFormData } from "./formDataTypes";

// export const transformFormDataToNested = (
//   flatData: FormData
// ): NestedFormData => {
//   const nestedData: NestedFormData = {};

//   // Transaction Report Section - always include if any field has value
//   const transactionReport: any = {};
//   if (flatData.startDate) transactionReport.startDate = flatData.startDate;
//   if (flatData.endDate) transactionReport.endDate = flatData.endDate;
//   if (flatData.reportName) transactionReport.reportName = flatData.reportName;
//   if (flatData.exportFormat)
//     transactionReport.exportFormat = flatData.exportFormat;

//   if (Object.keys(transactionReport).length > 0) {
//     nestedData.transactionReport = transactionReport;
//   }

//   // Schedule Section - only include if scheduleReport is "yes"
//   if (flatData.scheduleReport === "yes") {
//     const schedule: any = {
//       scheduleReport: "yes",
//     };

//     if (flatData.selectedScheduleType) {
//       schedule.selectedScheduleType = flatData.selectedScheduleType;

//       // Add nested schedule type fields based on selection
//       switch (flatData.selectedScheduleType) {
//         case "daily":
//           if (flatData.dailyTime) {
//             schedule.daily = { dailyTime: flatData.dailyTime };
//           }
//           break;
//         case "weekly":
//           if (flatData.weeklyDay) {
//             schedule.weekly = { weeklyDay: flatData.weeklyDay };
//           }
//           break;
//         case "biweekly":
//           if (flatData.biweeklyDay) {
//             schedule.biweekly = { biweeklyDay: flatData.biweeklyDay };
//           }
//           break;
//         case "monthly":
//           if (flatData.monthly) {
//             schedule.monthly = { monthly: flatData.monthly };
//           }
//           break;
//         case "quarterly":
//           if (flatData.quarterlyMonth || flatData.quarterlyDay) {
//             schedule.quarterly = {};
//             if (flatData.quarterlyMonth)
//               schedule.quarterly.quarterlyMonth = flatData.quarterlyMonth;
//             if (flatData.quarterlyDay)
//               schedule.quarterly.quarterlyDay = flatData.quarterlyDay;
//           }
//           break;
//         case "yearly":
//           if (flatData.yearlyMonth || flatData.yearlyDay) {
//             schedule.yearly = {};
//             if (flatData.yearlyMonth)
//               schedule.yearly.yearlyMonth = flatData.yearlyMonth;
//             if (flatData.yearlyDay)
//               schedule.yearly.yearlyDay = flatData.yearlyDay;
//           }
//           break;
//       }
//     }

//     // Add email fields if includeEmail is "yes"
//     if (flatData.includeEmail === "yes") {
//       schedule.includeEmail = "yes";
//       if (flatData.emailAddress) {
//         schedule.emailAddress = flatData.emailAddress;
//       }
//     }

//     nestedData.schedule = schedule;
//   }

//   // Match By Section - only include if a section is selected
//   if (flatData.selectedMatchBySection) {
//     const matchBy: any = {
//       selectedMatchBySection: flatData.selectedMatchBySection,
//     };

//     // Add nested match by fields based on selection
//     switch (flatData.selectedMatchBySection) {
//       case "cardHolder":
//         if (flatData.cardHolderList) {
//           matchBy.cardHolder = { cardHolderList: flatData.cardHolderList };
//         }
//         break;
//       case "cardNumber":
//         if (flatData.cardNumberList) {
//           matchBy.cardNumber = { cardNumberList: flatData.cardNumberList };
//         }
//         break;
//       case "unit":
//         if (flatData.unitList) {
//           matchBy.unit = { unitList: flatData.unitList };
//         }
//         break;
//       case "driverId":
//         if (flatData.driverIdList) {
//           matchBy.driverId = { driverIdList: flatData.driverIdList };
//         }
//         break;
//       case "odometer":
//         if (flatData.odometerMin || flatData.odometerMax) {
//           matchBy.odometer = {};
//           if (flatData.odometerMin)
//             matchBy.odometer.odometerMin = flatData.odometerMin;
//           if (flatData.odometerMax)
//             matchBy.odometer.odometerMax = flatData.odometerMax;
//         }
//         break;
//       case "subFleet":
//         if (flatData.subFleetList) {
//           matchBy.subFleet = { subFleetList: flatData.subFleetList };
//         }
//         break;
//       case "purchaseItems":
//         if (flatData.purchaseItemsList) {
//           matchBy.purchaseItems = {
//             purchaseItemsList: flatData.purchaseItemsList,
//           };
//         }
//         break;
//       case "otherInfo":
//         if (flatData.otherInfoList) {
//           matchBy.otherInfo = { otherInfoList: flatData.otherInfoList };
//         }
//         break;
//       case "city":
//         if (flatData.cityList) {
//           matchBy.city = { cityList: flatData.cityList };
//         }
//         break;
//       case "stateProvince":
//         if (flatData.stateProvinceList) {
//           matchBy.stateProvince = {
//             stateProvinceList: flatData.stateProvinceList,
//           };
//         }
//         break;
//       case "country":
//         if (flatData.countrySelection) {
//           matchBy.country = { countrySelection: flatData.countrySelection };
//         }
//         break;
//       case "invoiceNumber":
//         if (flatData.invoiceNumberList) {
//           matchBy.invoiceNumber = {
//             invoiceNumberList: flatData.invoiceNumberList,
//           };
//         }
//         break;
//       case "funding":
//         if (flatData.fundingType) {
//           matchBy.funding = { fundingType: flatData.fundingType };
//         }
//         break;
//     }

//     nestedData.matchBy = matchBy;
//   }

//   // Display Features Section - only include if any display feature field has value
//   const displayFeatures: any = {};

//   if (flatData.displayFeatureOption) {
//     displayFeatures.displayFeatureOption = flatData.displayFeatureOption;
//   }
//   if (flatData.showEntireCardNumber === "yes") {
//     displayFeatures.showEntireCardNumber = "yes";
//   }
//   if (flatData.showOnlyNegativeAmounts === "yes") {
//     displayFeatures.showOnlyNegativeAmounts = "yes";
//   }
//   if (flatData.currency) {
//     displayFeatures.currency = flatData.currency;
//   }

//   if (Object.keys(displayFeatures).length > 0) {
//     nestedData.displayFeatures = displayFeatures;
//   }

//   return nestedData;
// };
