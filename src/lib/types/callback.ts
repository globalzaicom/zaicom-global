import {z} from "zod";
import {CallbackReason} from "@/generated/prisma/enums"

export const createCallbackSchema = z.object({
    reason:z.enum(CallbackReason),
    name: z
        .string()
        .trim()
        .min(2, "Name must be at least 2 characters")
        .max(100, "Name cannot exceed 100 characters")
        .regex(
            /^[\p{L}\p{M}]+(?:[ .'-][\p{L}\p{M}]+)*$/u,
            "Please enter a valid name"
        ),
    phone: z
        .string()
        .trim()
        .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
    email:z.email().optional(),
    businessName: z
        .string()
        .trim()
        .min(2, "Business name must be at least 2 characters")
        .max(150, "Business name cannot exceed 150 characters")
        .regex(
            /^(?=.*\p{L})[\p{L}\p{M}\p{N} &.,'’()/_-]+$/u,
            "Enter a valid business name"
        ).optional(),
    message: z
        .string()
        .trim()
        .max(1000, "Message cannot exceed 1000 characters").optional(),

    preferredAt:z.date().optional(),
    serviceId:z.uuid().optional(),
    orderId:z.uuid().optional(),

})

export type CreateCallbackSchema = z.infer<typeof createCallbackSchema>