import {z} from "zod";

import { createCheckoutSchema } from "@/lib/types/checkout";
import { createDocumentSchema } from "@/lib/types/document";
import {infiniteScrollSchema} from "@/lib/types/page";
import { createPriceSchema } from "./price";

export const createOrderStepSchema = z.object({
    quantity:z.number(),
    serviceId:z.uuid(),
    checkout:createCheckoutSchema,
    documents:z.array(createDocumentSchema)
})

export const createOrderStepMerchantSchema = z.object({
    userId:z.string()
}).extend(createOrderStepSchema.shape)

export type CreateOrderStepMerchantSchema = z.infer<typeof createOrderStepMerchantSchema>

export type CreateOrderStepSchema = z.infer<typeof createOrderStepSchema>;

export const orderFilterSchema = z.object({
    search:z.string().optional(),
}).extend(infiniteScrollSchema.shape);

export type OrderFilterSchema = z.infer<typeof orderFilterSchema>

export const createOrderStepAdminSchema = z.object({
    merchantId:z.string().optional(),
    price:createPriceSchema.omit({isActive:true}).optional()
}).extend(createOrderStepMerchantSchema.shape)

export type CreateOrderStepAdminSchema = z.infer<typeof createOrderStepAdminSchema>

