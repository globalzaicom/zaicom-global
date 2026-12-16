import {z} from "zod";
import { infiniteScrollSchema } from "@/lib/types/page";

export const roleEnum = z.enum(["user","merchant","admin"])

export type RoleEnum = z.infer<typeof roleEnum>

export const filterUsersSchema = z.object({
    search:z.string().optional(),
    role:roleEnum.optional()

}).extend(infiniteScrollSchema.shape)

export type FilterUsersSchema = z.infer<typeof filterUsersSchema>


export const banUserSchema = z.object({
    userId:z.string(),
    banReason:z.string().trim().optional(),
    banExpiresIn:z.number().min(0).optional()
})

export type BanUsersSchema = z.infer<typeof banUserSchema>

const PASSWORD_REGEX =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}$/;
const NAME_REGEX = /^[\p{L}]+(?:[\s'-][\p{L}]+)*$/u;

export const createUserSchema = z.object({
    email:z.email(),
    password:z.string()
        .trim()
        .min(8, "Password must be at least 8 characters")
        .max(128, "Password must be at most 128 characters")
        .regex(
            PASSWORD_REGEX,
            "Password must include uppercase, lowercase, a number, and a special character",
        ),
    name: z
            .string()
            .trim()
            .min(2, "Name must be at least 2 characters")
            .max(100, "Name must be at most 100 characters")
            .regex(
                NAME_REGEX,
                "Name can only contain letters, spaces, hyphens (-), and apostrophes (')",
            ),
    role:z.enum(["user","merchant"]),

})

export type CreateUserSchema = z.infer<typeof createUserSchema>