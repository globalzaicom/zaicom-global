import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { createCallbackSchema } from "@/lib/types/callback";
import { inferRouterOutputs, TRPCError } from "@trpc/server";
import { CallbackService } from "@/services/callback.service";

export const callbackRouter = createTRPCRouter({

    createCallback: publicProcedure.input(createCallbackSchema).mutation(async ({ input, ctx }) => {
        try {
            const user = ctx.session?.user
            const callbackService = new CallbackService(ctx.db);
            return await callbackService.createCallback(input, user?.id)
        } catch (error) {
            if (error instanceof TRPCError) {
                throw error;
            }
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: `Failed to create callback: ${message}`,
            });
        }
    })
})

export type CallbackRouterOutputs = inferRouterOutputs<typeof callbackRouter>