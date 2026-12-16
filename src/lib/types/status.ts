import {z} from "zod";
import { OrderState } from "@/generated/prisma/enums";
import { createDocumentSchema } from "@/lib/types/document";

export const createStatusSchema =z.object({
    orderId:z.uuid(),
    status:z.enum(OrderState),
    note:z.string().trim().optional(),
    document:createDocumentSchema.optional(),
})

export type CreateStatusSchema = z.infer<typeof createStatusSchema>