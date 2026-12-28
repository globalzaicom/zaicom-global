import {z} from "zod";
import { createDocumentRequirementSchema } from "@/lib/types/document";
import { createPriceSchema } from "@/lib/types/price";
import {infiniteScrollSchema} from "@/lib/types/page";
import {ServiceType} from "@/generated/prisma/enums";

export const createServiceSchema = z.object({
    type:z.enum(ServiceType),
    name:z.string().trim().min(1, "Service name is required").max(100, "Service name must be less than 100 character"),
    description: z.string().trim().optional(),
    categoryId: z.uuid().optional(),
    slug: z.string().trim().min(1, "Category slug is required").max(100, "Category slug must be less than 100 characters"),
})

export type CreateServiceSchema = z.infer<typeof createServiceSchema>

export const createServiceStepSchema = z.object({
    service:createServiceSchema,
    documents:z.array(createDocumentRequirementSchema).min(1),
    price:createPriceSchema.optional()
})

export type CreateServiceStepSchema = z.infer<typeof createServiceStepSchema>;


export const filterServiceSchema = z.object({
    search: z.string().trim().optional(),
    categoryId:z.uuid().optional(),
    slug:z.string().optional(),
    isActive:z.boolean().optional(),
    type:z.enum(ServiceType).optional()
}).extend(infiniteScrollSchema.shape);

export type FilterServiceSchema = z.infer<typeof filterServiceSchema>;


export const editServiceSchema = createServiceSchema.omit({description:true}).partial().extend({
    id:z.uuid(),
    description:z.string().trim().nullable(),
})

export type EditServiceSchema = z.infer<typeof editServiceSchema>;