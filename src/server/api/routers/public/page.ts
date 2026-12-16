import {createTRPCRouter, publicProcedure} from "@/server/api/trpc";
import {PageService} from "@/services/page.service";
import {path} from "@/lib/types/page"
import {inferRouterOutputs, TRPCError} from "@trpc/server";

export const pageRouter = createTRPCRouter({
        getPage: publicProcedure
        .input(path)
        .query(async ({ input, ctx }) => {
            try {
                const pageService = new PageService(ctx.db)
                return await pageService.getPageByPath(input);
            } catch (error) {
                
                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to fetch page: ${message}`,
                });
            }
        }),
})

export type PageRouterOutputs = inferRouterOutputs<typeof pageRouter>;