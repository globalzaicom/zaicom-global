import {createTRPCRouter, publicProcedure} from "@/server/api/trpc";
import {PriceService} from "@/services/price.service";
import {inferRouterOutputs, TRPCError} from "@trpc/server";
import {z} from "zod";

export const priceRouter = createTRPCRouter({
        getCurrentPrice: publicProcedure
        .input(z.uuid())
        .query(async ({ input, ctx }) => {
            try {
                const priceService = new PriceService(ctx.db);
                return priceService.getCurrentPriceByServiceId(input)
            } catch (error) {
                
                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to fetch requiredDocuments: ${message}`,
                });
            }
        }),
})

export type PriceRouterOutputs = inferRouterOutputs<typeof priceRouter>;