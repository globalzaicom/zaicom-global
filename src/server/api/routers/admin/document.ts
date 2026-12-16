import {adminProcedure, createTRPCRouter} from "@/server/api/trpc";
import {DocumentService} from "@/services/document.service";
import {inferRouterOutputs, TRPCError} from "@trpc/server";
import {createDocumentRequirementWithServiceIdSchema} from "@/lib/types/document";
import {roleParser} from "@/lib/helpers/role";
import {auth} from "@/lib/auth";
import {z} from "zod";

export const documentRouter = createTRPCRouter({
    
    createDocumentRequirement: adminProcedure
        .input(createDocumentRequirementWithServiceIdSchema)
        .mutation(async ({ input, ctx }) => {
            try {
                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        role: roleParser(user.role),
                        permissions: {
                            "documentRequirement": ["create"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to create a document requirement."
                    });
                }
                const documentService = new DocumentService(ctx.db);
                return documentService.createDocumentRequirement(input, input.serviceId)
            } catch (error) {

                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to create document requirement: ${message}`,
                });
            }
        }),
    deleteDocumentRequirement: adminProcedure
        .input(z.uuid())
        .mutation(async ({ input, ctx }) => {
            try {
                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        role: roleParser(user.role),
                        permissions: {
                            "documentRequirement": ["delete"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to delete a document requirement."
                    });
                }
                const documentService = new DocumentService(ctx.db);
                return documentService.deleteRequiredDocument(input)
            } catch (error) {

                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to create document requirement: ${message}`,
                });
            }
        }),

})

export type DocumentRouterOutputs = inferRouterOutputs<typeof documentRouter>;