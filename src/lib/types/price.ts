import {z} from "zod";
import { CommType } from "@/generated/prisma/enums";

export const commissionType = z.enum(CommType);

export const createPriceSchema = z.object({
    amount:z.number().min(0),
    commType:commissionType,
    commValue:z.number().min(0),
    finalPrice:z.number().min(0),
    isActive:z.boolean()
})

export const createPriceWithServiceIdSchema = z.object({
    serviceId:z.uuid()
}).extend(createPriceSchema.shape);

export type CreatePriceWithServiceIdSchema = z.infer<typeof createPriceWithServiceIdSchema>;

export type CreatePriceSchema = z.infer<typeof createPriceSchema>