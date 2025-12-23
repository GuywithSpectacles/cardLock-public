// constants/clientFields.ts

import { canadaProvinces } from "./locations";

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldConfig {
  name: string;
  label: string;
  type: "text" | "email" | "number" | "select" | "date" | "textarea";
  required: boolean;
  options?: FieldOption[];
  isDynamic?: boolean;
}

export const clientFields: FieldConfig[] = [
  {
    name: "businessName",
    label: "Business Name",
    type: "text",
    required: true,
  },
  {
    name: "email",
    label: "Email",
    type: "email",
    required: true,
  },
  {
    name: "address",
    label: "Address",
    type: "text",
    required: false,
  },
  {
    name: "website",
    label: "Website",
    type: "text",
    required: false,
  },
  {
    name: "noOfCards",
    label: "No of Cards",
    type: "number",
    required: false,
  },
  {
    name: "currentSuppliers",
    label: "Current Suppliers",
    type: "text",
    required: false,
  },
  {
    name: "phoneCall",
    label: "Phone Call",
    type: "text",
    required: false,
  },
  {
    name: "contactNumber",
    label: "Contact Number",
    type: "text",
    required: false,
  },
  {
    name: "stateProvince",
    label: "State/Province",
    type: "select",
    required: false,
    options: canadaProvinces,
  },
  {
    name: "marginCentsPerLiter",
    label: "Margin (Cents per liter)",
    type: "number",
    required: false,
  },
  {
    name: "estimatedFullVolume",
    label: "Estimated Full Volume",
    type: "select",
    required: false,
    options: [
      { value: "", label: "Type here" },
      { value: "low", label: "Low (0-1000L)" },
      { value: "medium", label: "Medium (1000-5000L)" },
      { value: "high", label: "High (5000L+)" },
    ],
  },
  {
    name: "signupDate",
    label: "Signup Date",
    type: "date",
    required: false,
  },
  {
    name: "notes",
    label: "Notes",
    type: "textarea",
    required: false,
  },
];
