import type { ReportAction } from "../../user/reports/types";
import { useDealerTransactionActions } from "./DealerTransactionOptions";
import { useInclusiveCanadianFuelActions } from "./exclusiveCanadianReport";
import { useCardStatusActions } from "./useCardStatus";
import { useCustomTransactionActions } from "./useCustomTransactionActions";
import { useFuelTaxActions } from "./useFuelTaxActions";

export const useReportActions = (reportType: string): ReportAction[] => {
  const custom = useCustomTransactionActions();
  const fuel = useFuelTaxActions();
  const dealer = useDealerTransactionActions();
  const inclusiveCanadianFuel = useInclusiveCanadianFuelActions();
  const cardStatus = useCardStatusActions();
  switch (reportType) {
    case "custom-transaction":
      return custom;
    case "fuel-tax":
      return fuel;
    case "dealer-transaction":
      return dealer;
    case "inclusive-canadian-fuel":
      return inclusiveCanadianFuel;
    case "card-status":
      return cardStatus;
    default:
      return [];
  }
};
