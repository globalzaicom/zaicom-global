import {createTRPCRouter, adminProcedure} from "@/server/api/trpc";
import {PriceService} from "@/services/price.service";
import {createPriceWithServiceIdSchema} from "@/lib/types/price";
import {inferRouterOutputs, TRPCError} from "@trpc/server";
import {z} from "zod";
import {roleParser} from "@/lib/helpers/role";
import {auth} from "@/lib/auth";

export const priceRouter = createTRPCRouter({
    getPrices: adminProcedure
        .input(z.uuid())
        .query(async ({ input, ctx }) => {
            try {
                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        role: roleParser(user.role),
                        permissions: {
                            "price": ["readAll"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to read prices."
                    });
                }
                const priceService = new PriceService(ctx.db);
                return priceService.getPricesByServiceId(input)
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
    createPrice: adminProcedure
        .input(createPriceWithServiceIdSchema)
        .mutation(async ({ input, ctx }) => {
            try {
                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        role: roleParser(user.role),
                        permissions: {
                            "price": ["create"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to create price."
                    });
                }
                return await ctx.db.$transaction(async(db)=>{
                    const priceService = new PriceService(db);
                    return priceService.createPrice(input,input.serviceId)
                })

            } catch (error) {

                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to create price: ${message}`,
                });
            }
        }),

    markActivePrice: adminProcedure
        .input(z.uuid())
        .mutation(async ({ input, ctx }) => {
            try {
                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        role: roleParser(user.role),
                        permissions: {
                            "price": ["activate"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to activate price."
                    });
                }
                return await ctx.db.$transaction(async(db)=>{
                    const priceService = new PriceService(db);
                    return priceService.markActivePrice(input)
                })

            } catch (error) {

                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to mark active price: ${message}`,
                });
            }
        }),

})

export type PriceRouterOutputs = inferRouterOutputs<typeof priceRouter>;