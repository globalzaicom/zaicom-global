import {z} from "zod";
import { PaymentProvider } from "@/generated/prisma/enums";
import { currencyEnum } from "@/lib/types/razorpay";

export const createPaymentSchema = z.object({
    userId:z.string(),
    orderId:z.uuid(),
    txnId:z.string(),
    provider:z.enum(PaymentProvider),
    currency:currencyEnum,
    amount:z.number().min(0)
})

export type CreatePaymentSchema = z.infer<typeof createPaymentSchema>;