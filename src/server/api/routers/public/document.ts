import {createTRPCRouter, publicProcedure} from "@/server/api/trpc";
import {DocumentService} from "@/services/document.service";
import {inferRouterOutputs, TRPCError} from "@trpc/server";
import {z} from "zod";

export const documentRouter = createTRPCRouter({
        getRequiredDocuments: publicProcedure
        .input(z.uuid())
        .query(async ({ input, ctx }) => {
            try {
                const documentService = new DocumentService(ctx.db);
                return documentService.getRequiredDocumentsByServiceId(input)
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
    getRequiredDocumentsBySlug: publicProcedure
        .input(z.string())
        .query(async ({ input, ctx }) => {
            try {
                const documentService = new DocumentService(ctx.db);
                return documentService.getRequiredDocumentsBySlug(input)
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

export type DocumentRouterOutputs = inferRouterOutputs<typeof documentRouter>;