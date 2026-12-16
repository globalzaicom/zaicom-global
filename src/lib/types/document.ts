import {z} from "zod";

export const createDocumentSchema = z.object({
    name: z.string().min(1, "Name is required"),
    key: z.string().min(1, "Key is required"),
    fileName: z.string().min(1, "File name is required"),
    mimeType: z.string().min(1, "MIME type is required"),
    sizeBytes: z.number().min(1, "Size must be greater than 0"),
    url: z.url().optional(),
});

export type CreateDocumentSchema = z.infer<typeof createDocumentSchema>;
export const documentSchema = createDocumentSchema.extend({
    id: z.string(),
    createdAt: z.date(),
    updatedAt: z.date(),
    uploadedById: z.string().optional(),
});

export type DocumentSchema = z.infer<typeof documentSchema>;

export const allowedMimeTypeSchema = z.enum([
  "image/jpeg",
  "image/png",
  "image/jpg",
  "application/pdf",
]);

export type AllowedMimeTypeSchema = z.infer<typeof allowedMimeTypeSchema>

export const createDocumentRequirementSchema = z.object({
    name: z.string().trim().min(1, "Document name is required").max(100, "Document name must be less than 100 characters").regex(/^[a-zA-Z0-9\s]+$/, "Document name can only contain letters, numbers, and spaces"),
    description: z.string().trim().optional(),
    mimeType:allowedMimeTypeSchema,
    required:z.boolean()
})

export const createDocumentRequirementWithServiceIdSchema=z.object({
    serviceId:z.uuid()
}).extend(createDocumentRequirementSchema.shape);

export type CreateDocumentRequirementWithServiceIdSchema = z.infer<typeof createDocumentRequirementWithServiceIdSchema>;

export type CreateDocumentRequirementSchema = z.infer<typeof createDocumentRequirementSchema>;