// constants/matchByFields.ts
export interface FieldOption {
  value: string;
  label: string;
}

export interface MatchByFieldConfig {
  name: string;
  label?: string;
  type: "select" | "text" | "radio" | "number" | "checkbox";
  options?: FieldOption[];
  placeholder?: string;
  isRange?: boolean; // For fields like Odometer that have Min/Max
}

export interface MatchBySection {
  value: string;
  label: string;
  fields: MatchByFieldConfig[];
}

export const matchBySections: MatchBySection[] = [
  {
    value: "cardHolder",
    label: "Card Holder",
    fields: [
      {
        name: "cardHolderList",
        label: "",
        type: "select",
        options: [
          { value: "", label: "Select Card Holder" },
          { value: "list", label: "List" },
          { value: "john_doe", label: "John Doe" },
          { value: "jane_smith", label: "Jane Smith" },
          { value: "bob_johnson", label: "Bob Johnson" },
        ],
      },
    ],
  },
  {
    value: "policy",
    label: "Policy",
    fields: [
      {
        name: "policyList",
        label: "",
        type: "select",
        options: [
          { value: "", label: "Select Card Holder" },
          { value: "list", label: "List" },
          { value: "john_doe", label: "John Doe" },
          { value: "jane_smith", label: "Jane Smith" },
          { value: "bob_johnson", label: "Bob Johnson" },
        ],
      },
    ],
  },
  {
    value: "cardNumber",
    label: "Card Number",
    fields: [
      {
        name: "cardNumberList",
        label: "",
        type: "select",
        options: [
          { value: "", label: "Select Card Number" },
          { value: "list", label: "List" },
          { value: "1234", label: "1234" },
          { value: "5678", label: "5678" },
          { value: "9012", label: "9012" },
        ],
      },
    ],
  },
  {
    value: "unit",
    label: "Unit",
    fields: [
      {
        name: "unitList",
        label: "",
        type: "select",
        options: [
          { value: "", label: "Select Unit" },
          { value: "list", label: "List" },
          { value: "unit_1", label: "Unit 1" },
          { value: "unit_2", label: "Unit 2" },
          { value: "unit_3", label: "Unit 3" },
        ],
      },
    ],
  },
  // {
  //   value: "driverId",
  //   label: "Driver ID",
  //   fields: [
  //     {
  //       name: "driverIdList",
  //       label: "",
  //       type: "select",
  //       options: [
  //         { value: "", label: "Select Driver ID" },
  //         { value: "list", label: "List" },
  //         { value: "driver_001", label: "Driver 001" },
  //         { value: "driver_002", label: "Driver 002" },
  //         { value: "driver_003", label: "Driver 003" },
  //       ],
  //     },
  //   ],
  // },
  {
    value: "odometer",
    label: "Odometer",
    fields: [
      {
        name: "odometerMin",
        label: "Min",
        type: "text",
        placeholder: "Min",
        isRange: true,
      },
      {
        name: "odometerMax",
        label: "Max",
        type: "text",
        placeholder: "Max",
        isRange: true,
      },
    ],
  },
  // {
  //   value: "subFleet",
  //   label: "Sub Fleet",
  //   fields: [
  //     {
  //       name: "subFleetList",
  //       label: "",
  //       type: "select",
  //       options: [
  //         { value: "", label: "Select Sub Fleet" },
  //         { value: "list", label: "List" },
  //         { value: "fleet_a", label: "Fleet A" },
  //         { value: "fleet_b", label: "Fleet B" },
  //         { value: "fleet_c", label: "Fleet C" },
  //       ],
  //     },
  //   ],
  // },
  {
    value: "purchaseItems",
    label: "Purchase Items",
    fields: [
      {
        name: "purchaseItemsList",
        label: "",
        type: "select",
        options: [
          { value: "", label: "Select Purchase Items" },
          { value: "all_diesel", label: "All diesel Products" },
          { value: "gasoline", label: "Gasoline" },
          { value: "diesel", label: "Diesel" },
          { value: "premium", label: "Premium" },
        ],
      },
    ],
  },
  {
    value: "otherInfo",
    label: "Other Info",
    fields: [
      {
        name: "otherInfoList",
        label: "",
        type: "select",
        placeholder: "Select Other Info",
        options: [
          { value: "", label: "Select Other Info" }, // placeholder
          { value: "BLID", label: "BILLING ID" },
          { value: "CARR", label: "CARRIER ID" },
          { value: "CNTN", label: "CONTROL NUMBER" },
          { value: "DLIC", label: "DRIVER LICENSE #" },
          { value: "DLST", label: "DRIVER LICENSE STATE" },
          { value: "FCAP", label: "Fuel Tank Capacity" },
          { value: "HBRD", label: "HUBOMETER" },
          { value: "LICN", label: "LICENSE NUMBER" },
          { value: "PONB", label: "PURCHASE ORDER #" },
          { value: "FTYP", label: "Required Fuel Type" },
          { value: "TRLR", label: "TRAILER NUMBER" },
          { value: "TRIP", label: "TRIP NUMBER" },
        ],
      },
    ],
  },
  {
    value: "location",
    label: "Location ID",
    fields: [
      {
        name: "locationId",
        label: "",
        type: "text",
        placeholder: "Enter Location ID",
      },
    ],
  },
  {
    value: "chain",
    label: "Chain ID",
    fields: [
      {
        name: "chainId",
        label: "",
        type: "select",
        placeholder: "Select Chain",
        options: [
          { value: "0", label: "0 - Other" },
          { value: "1", label: "1 - PILOT FLYING J" },
          { value: "2", label: "2 - LOVES" },
          { value: "3", label: "3 - TA/PETRO" },
          { value: "4", label: "4 - SAPP BROTHERS" },
          { value: "5", label: "5 - WILCO" },
          { value: "6", label: "6 - SPEEDWAY" },
          { value: "7", label: "7 - QUIK TRIP" },
          { value: "8", label: "8 - KANGAROO / PANTRY" },
          { value: "9", label: "9 - PETRO CANADA" },
          { value: "10", label: "10 - IMPERIAL OIL" },
          { value: "11", label: "11 - KWIK TRIP" },
          { value: "12", label: "12 - QUICK FUEL" },
          { value: "13", label: "13 - AMBEST" },
          { value: "14", label: "14 - CAT SCALES" },
          { value: "15", label: "15 - EXXONMOBIL_US_OTR_NETWORK" },
          { value: "16", label: "16 - QUARLES" },
          { value: "17", label: "17 - MAVERIK" },
          { value: "18", label: "18 - IRVING 24" },
          { value: "19", label: "19 - ROAD RANGER" },
          { value: "20", label: "20 - MOBILE FUELERS" },
          { value: "22", label: "22 - Eclipse Advantage LLC" },
          { value: "23", label: "23 - CAPSTONE" },
          { value: "24", label: "24 - ROADSYNC" },
          { value: "25", label: "25 - SC FUELS" },
          { value: "26", label: "26 - CIRCLE K STORES" },
          { value: "27", label: "27 - RACETRAC" },
          { value: "28", label: "28 - CASEYS" },
          { value: "29", label: "29 - GPM" },
          { value: "30", label: "30 - ALLSUPS YESWAY" },
          { value: "101", label: "101 - WEX NAF" },
        ],
      },
    ],
  },
  {
    value: "city",
    label: "City",
    fields: [
      {
        name: "city",
        label: "",
        type: "text",
        placeholder: "Enter City",
      },
    ],
  },
  {
    value: "stateProvince",
    label: "State/Province",
    fields: [
      {
        name: "stateProvinceList",
        label: "",
        type: "select",
        options: [
          { value: "AB", label: "Alberta" },
          { value: "AZ", label: "Arizona" },
          { value: "AR", label: "Arkansas" },
          { value: "AL", label: "Alabama" },
          { value: "AK", label: "Alaska" },
          { value: "BC", label: "British Columbia" },
          { value: "CT", label: "Connecticut" },
          { value: "CO", label: "Colorado" },
          { value: "CA", label: "California" },
          { value: "DC", label: "District of Columbia" },
          { value: "DE", label: "Delaware" },
          { value: "FL", label: "Florida" },
          { value: "GA", label: "Georgia" },
          { value: "HI", label: "Hawaii" },
          { value: "IN", label: "Indiana" },
          { value: "IL", label: "Illinois" },
          { value: "ID", label: "Idaho" },
          { value: "IA", label: "Iowa" },
          { value: "KY", label: "Kentucky" },
          { value: "KS", label: "Kansas" },
          { value: "LA", label: "Louisiana" },
          { value: "MB", label: "Manitoba" },
          { value: "MT", label: "Montana" },
          { value: "MS", label: "Mississippi" },
          { value: "MO", label: "Missouri" },
          { value: "MN", label: "Minnesota" },
          { value: "MI", label: "Michigan" },
          { value: "ME", label: "Maine" },
          { value: "MD", label: "Maryland" },
          { value: "MA", label: "Massachusetts" },
          { value: "NL", label: "Newfoundland" },
          { value: "NB", label: "New Brunswick" },
          { value: "NU", label: "Nunavut" },
          { value: "NT", label: "NW Territories" },
          { value: "NS", label: "Nova Scotia" },
          { value: "NY", label: "New York" },
          { value: "NV", label: "Nevada" },
          { value: "NM", label: "New Mexico" },
          { value: "NJ", label: "New Jersey" },
          { value: "NH", label: "New Hampshire" },
          { value: "NE", label: "Nebraska" },
          { value: "ND", label: "North Dakota" },
          { value: "NC", label: "North Carolina" },
          { value: "ON", label: "Ontario" },
          { value: "OR", label: "Oregon" },
          { value: "OK", label: "Oklahoma" },
          { value: "OH", label: "Ohio" },
          { value: "PE", label: "Prince Edward Island" },
          { value: "PA", label: "Pennsylvania" },
          { value: "QC", label: "Quebec" },
          { value: "RI", label: "Rhode Island" },
          { value: "SK", label: "Saskatchewan" },
          { value: "SD", label: "South Dakota" },
          { value: "SC", label: "South Carolina" },
          { value: "TN", label: "Tennessee" },
          { value: "TX", label: "Texas" },
          { value: "UT", label: "Utah" },
          { value: "VT", label: "Vermont" },
          { value: "VA", label: "Virginia" },
          { value: "WA", label: "Washington" },
          { value: "WY", label: "Wyoming" },
          { value: "WV", label: "West Virginia" },
          { value: "WI", label: "Wisconsin" },
          { value: "YT", label: "Yukon" },
        ],
      },
    ],
  },
  {
    value: "country",
    label: "Country",
    fields: [
      {
        name: "countrySelection",
        label: "",
        type: "radio",
        options: [
          { value: "united_states", label: "United States" },
          { value: "canada", label: "Canada" },
        ],
      },
    ],
  },
  {
    value: "contract",
    label: "Contract",
    fields: [
      {
        name: "contract",
        label: "",
        type: "select",
        options: [
          { value: "8655", label: "8655 - SIGNATURE FUEL DISTRIBUTORS" },
          { value: "8656", label: "8656 - SIGNATURE FUEL DISTRIBUTORS" },
          { value: "10687", label: "10687 - SIGNATURE FUEL DISTRIBUTORS" },
          { value: "10732", label: "10732 - SIGNATURE FUEL DISTRIBUTORS" },
        ],
      },
    ],
  },
  {
    value: "invoiceNumber",
    label: "Invoice Number",
    fields: [
      {
        name: "invoiceNumberList",
        label: "",
        type: "text",
        placeholder: "Enter invoice numbers (comma-separated)",
      },
      {
        name: "invoiceExactMatch",
        label: "Invoice Exact Match",
        type: "checkbox",
      },
    ],
  },
  {
    value: "arNumber",
    label: "AR Number",
    fields: [
      {
        name: "arNumber",
        label: "",
        type: "select", // changed from "number" to "select"
        placeholder: "Select AR Number",
        options: [
          { value: "", label: "Select AR Number" }, // placeholder
          {
            value: "C1732229360",
            label: "C1732229360 - SIGNATURE FUEL DISTRIBUTORS",
          },
          {
            value: "1690102400554",
            label: "1690102400554 - SIGNATURE FUEL DISTRIBUTORS",
          },
          {
            value: "1690202500057",
            label: "1690202500057 - SIGNATURE FUEL DISTRIBUTORS",
          },
          {
            value: "1690302500016",
            label: "1690302500016 - SIGNATURE FUEL DISTRIBUTORS",
          },
        ],
      },
    ],
  },
  {
    value: "funding",
    label: "Funding",
    fields: [
      {
        name: "fundingType",
        label: "",
        type: "radio",
        options: [
          { value: "direct_bill", label: "Direct Bill Transactions" },
          { value: "funded", label: "Funded Transactions" },
        ],
      },
    ],
  },
];
