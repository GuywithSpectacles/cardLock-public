// constants/displayFeaturesFields.ts
export interface FieldOption {
  value: string;
  label: string;
}

export interface DisplayFeatureFieldConfig {
  name: string;
  label: string;
  type: "checkbox" | "select";
  options?: FieldOption[];
  helperText?: string;
}

export const displayFeaturesFields: DisplayFeatureFieldConfig[] = [
  {
    name: "showEntireCardNumber",
    label: "Show Entire Card Number",
    type: "checkbox",
    helperText: "List full card number",
  },
  {
    name: "showOnlyNegativeAmounts",
    label: "Show Only Negative Amounts",
    type: "checkbox",
    helperText: "List only credits",
  },
  {
    name: "currency",
    label: "Currency",
    type: "select",
    options: [
      { value: "CAD", label: "CAD/Liters" },
      { value: "USD", label: "USD/Gallons" },
      { value: "MXN", label: "EUR/Liters" },
      { value: "MULTI", label: "GBP/Liters" },
    ],
  },
];
