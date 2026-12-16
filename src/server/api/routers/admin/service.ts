import {adminProcedure, createTRPCRouter} from "@/server/api/trpc";
import {createServiceStepSchema,editServiceSchema} from "@/lib/types/service";
import {auth} from "@/lib/auth";
import {inferRouterOutputs, TRPCError} from "@trpc/server";
import {roleParser} from "@/lib/helpers/role";
import {ServiceService} from "@/services/service.service";
import {DocumentService} from "@/services/document.service";
import {PriceService} from "@/services/price.service";
import {z} from "zod";

export const serviceRouter = createTRPCRouter({
    createService: adminProcedure
        .input(createServiceStepSchema).mutation(async ({ input, ctx }) => {
            try {

                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        role: roleParser(user.role),
                        permissions: {
                            "service":["create"],
                            "documentRequirement":["create"],
                            "price":["create"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to create a page."
                    });
                }

                return await ctx.db.$transaction(async db => {
                    const serviceService = new ServiceService(db);
                    const createdService = await serviceService.createService(input.service);
                    const documentService = new DocumentService(db);
                    const createdDocuments = await documentService.createManyDocumentRequirement(input.documents, createdService.id);
                    const priceService = new PriceService(db);
                    const createdPrice = await priceService.createPrice(input.price, createdService.id)
                    return {
                        service: createdService,
                        documents: createdDocuments,
                        price: createdPrice
                    }

                });
            } catch (error) {
                
                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to create service: ${message}`,
                });


            }
        }),

        getServiceDetailsBySlug: adminProcedure
        .input(z.string()).mutation(async ({ input, ctx }) => {
            try {
                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        role: roleParser(user.role),
                        permissions: {
                            "service":["read"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to read service."
                    });
                }

               const serviceService =new ServiceService(ctx.db);
               return await serviceService.getServiceDetailsBySlug(input);
            } catch (error) {
                
                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to fetch service: ${message}`,
                });


            }
        }),

    deActivateService:adminProcedure.input(z.uuid()).mutation(async ({ input, ctx }) => {
        try{
            const user = ctx.session.user;
            const hasPermission = await auth.api.userHasPermission({
                body: {
                    userId: user.id,
                    role: roleParser(user.role),
                    permissions: {
                        "service":["deActivate"],
                    }
                }
            })

            if (!hasPermission.success) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: "You do not have permission to de-activate service."
                });
            }

            const serviceService =new ServiceService(ctx.db);
            return await serviceService.deActiveService(input);
        }catch (error){
            if (error instanceof TRPCError) {
                throw error;
            }
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: `Failed to de-activate service: ${message}`,
            });
        }
    }),
    activeService:adminProcedure.input(z.uuid()).mutation(async ({ input, ctx }) => {
        try{
            const user = ctx.session.user;
            const hasPermission = await auth.api.userHasPermission({
                body: {
                    userId: user.id,
                    role: roleParser(user.role),
                    permissions: {
                        "service":["activate"],
                    }
                }
            })

            if (!hasPermission.success) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: "You do not have permission to activate service."
                });
            }

            const serviceService =new ServiceService(ctx.db);
            return await serviceService.activateService(input);
        }catch (error){
            if (error instanceof TRPCError) {
                throw error;
            }
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: `Failed to activate service: ${message}`,
            });
        }
    }),
    updateService:adminProcedure.input(editServiceSchema).mutation(async ({ input, ctx }) => {
        try{
            const user = ctx.session.user;
            const hasPermission = await auth.api.userHasPermission({
                body: {
                    userId: user.id,
                    role: roleParser(user.role),
                    permissions: {
                        "service":["update"],
                    }
                }
            })

            if (!hasPermission.success) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: "You do not have permission to update service."
                });
            }

            const serviceService =new ServiceService(ctx.db);
            return await serviceService.updateService(input)
        }catch (error){
            if (error instanceof TRPCError) {
                throw error;
            }
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: `Failed to update service: ${message}`,
            });
        }
    }),
    deleteService:adminProcedure.input(z.uuid()).mutation(async ({ input, ctx }) => {
        try{
            const user = ctx.session.user;
            const hasPermission = await auth.api.userHasPermission({
                body: {
                    userId: user.id,
                    role: roleParser(user.role),
                    permissions: {
                        "service":["delete"],
                    }
                }
            })

            if (!hasPermission.success) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: "You do not have permission to delete service."
                });
            }

            const serviceService =new ServiceService(ctx.db);
            return await serviceService.deleteService(input)
        }catch (error){
            if (error instanceof TRPCError) {
                throw error;
            }
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: `Failed to delete service: ${message}`,
            });
        }
    })
})

export type serviceRouterOutputs = inferRouterOutputs<typeof serviceRouter>;