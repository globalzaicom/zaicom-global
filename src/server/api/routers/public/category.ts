import {createTRPCRouter, publicProcedure} from "@/server/api/trpc";
import {filterCategoriesSchema} from "@/lib/types/category";
import {CategoryService} from "@/services/category.service";
import {inferRouterOutputs, TRPCError} from "@trpc/server";
import {z} from "zod";

export const categoryRouter = createTRPCRouter({
        filterCategories: publicProcedure
        .input(filterCategoriesSchema)
        .query(async ({ input, ctx }) => {
            try {
                const categoryService = new CategoryService(ctx.db);
                return await categoryService.getCategories(input);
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

        getCategoryBySlug:publicProcedure
        .input(z.string())
        .query(async ({ input, ctx }) => {
            try {
                const categoryService = new CategoryService(ctx.db);
                return await categoryService.getCategoryBySlug(input);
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
})

export type CategoryRouterOutputs = inferRouterOutputs<typeof categoryRouter>;