import {z} from "zod";

export const createCheckoutSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must be 100 characters or fewer")
    .regex(
      /^[\p{L}\p{M}]+(?:[ .'-][\p{L}\p{M}]+)*$/u,
      "Please enter a valid full name",
    ),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Please enter a valid email address")),

  phone: z
    .string()
    .trim()
    .regex(
      /^[6-9]\d{9}$/,
      "Please enter a valid 10-digit mobile number",
    ),

  addressLine1: z
    .string()
    .trim()
    .min(5, "Address line 1 must be at least 5 characters")
    .max(200, "Address line 1 must be 200 characters or fewer"),

  addressLine2: z
    .string()
    .trim()
    .max(200, "Address line 2 must be 200 characters or fewer")
    .optional(),

  city: z
    .string()
    .trim()
    .min(2, "City is required")
    .max(100, "City must be 100 characters or fewer"),

  state: z
    .string()
    .trim()
    .min(2, "State is required")
    .max(100, "State must be 100 characters or fewer"),

  pincode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, "Please enter a valid 6-digit pincode"),

  country: z
    .string()
    .default("India"),

  companyName: z
    .string()
    .trim()
    .max(200, "Company name must be 200 characters or fewer")
    .optional(),

  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
      "Please enter a valid GSTIN",
    )
    .optional()
    .or(z.literal("")),

  notes: z
    .string()
    .trim()
    .max(1000, "Notes must be 1000 characters or fewer")
    .optional(),
});

export type CreateCheckoutSchema = z.input<
  typeof createCheckoutSchema
>;