// schemas/client.ts
import { z } from "zod";

export const clientSchema = z.object({
  businessName: z.string().min(1, "Business name is required"),
  email: z.string().email("Invalid email address"),
  address: z.string().optional(),
  // allow either a valid url OR an empty string (some backends allow "")
  website: z.string().url("Invalid URL").optional().or(z.literal("")),
  noOfCards: z.number().optional(),
  currentSuppliers: z.string().optional(),
  phoneCall: z.string().optional(),
  contactNumber: z.string().optional(),
  stateProvince: z.string().optional(),
  // backend uses marginCentsPerLiter (number) -- keep margin (string) as well for backward compatibility
  margin: z.string().optional(),
  marginCentsPerLiter: z.number().optional(),
  estimatedFullVolume: z.string().optional(),
  // coerce strings to Date (matches validateRegister's z.coerce.date().optional())
  signupDate: z.coerce.date().optional(),
  notes: z.string().optional(),
});

export type ClientFormData = z.infer<typeof clientSchema>;
