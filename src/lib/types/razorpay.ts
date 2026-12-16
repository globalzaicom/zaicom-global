import {z} from "zod";

export const currencyEnum = z.enum(["INR"])

export const createOrderSchema = z.object({
    orderId:z.uuid(),
    currency:currencyEnum,
    amount:z.number().min(1),
    receipt:z.string().max(40),
    userId:z.string(),
    name: z.string().trim().min(1, "Category name is required").max(100, "Category name must be less than 100 characters").regex(/^[a-zA-Z0-9\s]+$/, "Category name can only contain letters, numbers, and spaces"),
    email: z
    .email()
    .trim()
    .toLowerCase(),

  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Please enter a valid 10-digit mobile number"),
})

export type CreateOrderSchema = z.infer<typeof createOrderSchema>

export const verifyPaymentSchema = z.object({
  paymentId:z.string(),
  txnId:z.string(),
  signature:z.string()
})

export type VerifyPaymentSchema = z.infer<typeof verifyPaymentSchema>