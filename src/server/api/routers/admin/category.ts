import {adminProcedure, createTRPCRouter} from "@/server/api/trpc";
import {createCategorySchema,updateCategorySchema} from "@/lib/types/category";
import {CategoryService} from "@/services/category.service";
import {auth} from "@/lib/auth";
import {inferRouterOutputs, TRPCError} from "@trpc/server";
import {roleParser} from "@/lib/helpers/role";
import {z} from "zod";

export const categoryRouter = createTRPCRouter({
    createCategory: adminProcedure
        .input(createCategorySchema).mutation(async ({ input, ctx }) => {
            try {
                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        role: roleParser(user.role),
                        permissions: {
                            "category": ["create"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to create a category."
                    });
                }

                const categoryService = new CategoryService(ctx.db);
                return await categoryService.createCategory(input);
            } catch (error) {
                console.error("Error fetching categories with infinite scroll:", error);
                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to fetch categories: ${message}`,
                });


            }
        }),
    updateCategory:adminProcedure.input(updateCategorySchema).mutation(async ({ input, ctx }) => {
        try{
            const user = ctx.session.user;
            const hasPermission = await auth.api.userHasPermission({
                body: {
                    userId: user.id,
                    role: roleParser(user.role),
                    permissions: {
                        "category": ["update"]
                    }
                }
            })

            if (!hasPermission.success) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: "You do not have permission to update a category."
                });
            }
            const categoryService = new CategoryService(ctx.db);
            return await categoryService.updateCategory(input);
        } catch(error){
            if (error instanceof TRPCError) {
                throw error;
            }
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: `Failed to update categories: ${message}`,
            });
        }

    }),
    deleteCategory:adminProcedure.input(z.uuid()).mutation(async ({ input, ctx }) => {
        try{
            const user = ctx.session.user;
            const hasPermission = await auth.api.userHasPermission({
                body: {
                    userId: user.id,
                    role: roleParser(user.role),
                    permissions: {
                        "category": ["delete"]
                    }
                }
            })

            if (!hasPermission.success) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: "You do not have permission to delete a category."
                });
            }
            const categoryService = new CategoryService(ctx.db);
            return await categoryService.deleteCategory(input)
        } catch(error){
            if (error instanceof TRPCError) {
                throw error;
            }
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: `Failed to update categories: ${message}`,
            });
        }

    })
})

export type CategoryRouterOutputs = inferRouterOutputs<typeof categoryRouter>;