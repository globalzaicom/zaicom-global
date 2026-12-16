import {z} from "zod";
import {infiniteScrollSchema} from "@/lib/types/page";

export const createCategorySchema = z.object({
    name: z.string().trim().min(1, "Category name is required").max(100, "Category name must be less than 100 characters").regex(/^[a-zA-Z0-9\s]+$/, "Category name can only contain letters, numbers, and spaces"),
    description: z.string().trim().optional(),
    parentId: z.uuid().optional(),
    slug: z.string().trim().min(1, "Category slug is required").max(100, "Category slug must be less than 100 characters"),
});

export type CreateCategorySchema = z.infer<typeof createCategorySchema>;

export const categorySchema = createCategorySchema.extend({
    id: z.string(),
    createdAt: z.date(),
    updatedAt: z.date(),
});

export type CategorySchema = z.infer<typeof categorySchema>;


export const filterCategoriesSchema = z.object({
    search: z.string().trim().optional()
}).extend(infiniteScrollSchema.shape);

export type FilterCategoriesSchema = z.infer<typeof filterCategoriesSchema>;

export const updateCategorySchema = createCategorySchema.omit({description:true}).partial().extend({
    id:z.uuid(),
    description:z.string().trim().nullable()
});
export type UpdateCategorySchema = z.infer<typeof updateCategorySchema>;