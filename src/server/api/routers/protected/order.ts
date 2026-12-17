import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { OrderService } from "@/services/order.service";
import { inferRouterOutputs, TRPCError } from "@trpc/server";
import { verifyPaymentSchema } from "@/lib/types/razorpay";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { hasRole } from "@/lib/helpers/role";
import { orderFilterSchema } from "@/lib/types/order";

export const orderRouter = createTRPCRouter({
    verifyPayment: protectedProcedure
        .input(verifyPaymentSchema).mutation(async ({ input, ctx }) => {
            try {

                return await ctx.db.$transaction(async (db) => {
                    const orderService = new OrderService(db);
                    return await orderService.verifyPayment(input)
                })
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to verify payment: ${message}`,
                });


            }
        }),

    getOrderTotalDetails: protectedProcedure
        .input(z.uuid()).query(async ({ input, ctx }) => {
            try {
                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        permissions: {
                            "order": ["read"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to read order."
                    });
                }

                const rawSessionRole = ctx.session.user.role;
                const isAdmin = hasRole(rawSessionRole, "admin"); // true
                const isMerchant = hasRole(rawSessionRole, "merchant"); // true
                const isUser = hasRole(rawSessionRole, "user");
                const role = isAdmin ? "admin" : isMerchant ? "merchant" : isUser ? "user" : undefined
                if (!role) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "Unable to determine your role.",
                    });
                }
                const orderService = new OrderService(ctx.db);
                return await orderService.getOrderTotalDetails(input, role, ctx.session.user.id);
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to fetch order: ${message}`,
                });


            }
        }),
    getOrderTotalDetailsByOrderNumber: protectedProcedure
        .input(z.number()).query(async ({ input, ctx }) => {
            try {
                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        permissions: {
                            "order": ["read"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to read order."
                    });
                }

                const rawSessionRole = ctx.session.user.role;
                const isAdmin = hasRole(rawSessionRole, "admin"); // true
                const isMerchant = hasRole(rawSessionRole, "merchant"); // true
                const isUser = hasRole(rawSessionRole, "user");
                const role = isAdmin ? "admin" : isMerchant ? "merchant" : isUser ? "user" : undefined
                if (!role) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "Unable to determine your role.",
                    });
                }
                const orderService = new OrderService(ctx.db);
                return await orderService.getOrderTotalDetailsOrderNumber(input, role, ctx.session.user.id);
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to fetch order: ${message}`,
                });


            }
        }),
    getOrderDocumentsByOrderId: protectedProcedure
        .input(z.uuid()).query(async ({ input, ctx }) => {
            try {

                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        permissions: {
                            "document": ["read"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to read document."
                    });
                }

                const rawSessionRole = ctx.session.user.role;
                const isAdmin = hasRole(rawSessionRole, "admin"); // true
                const isMerchant = hasRole(rawSessionRole, "merchant"); // true
                const isUser = hasRole(rawSessionRole, "user");
                const role = isAdmin ? "admin" : isMerchant ? "merchant" : isUser ? "user" : undefined
                if (!role) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "Unable to determine your role.",
                    });
                }

                const payload = role === 'admin' ? { orderId: input } : role === 'merchant' ? { orderId: input, merchantId: ctx.session.user.id } : { orderId: input, userId: ctx.session.user.id }

                const orderService = new OrderService(ctx.db);
                return await orderService.getOrderDocumentsByOrderId(payload);
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to read documents: ${message}`,
                });


            }
        }),

    filterOrder: protectedProcedure.input(orderFilterSchema).query(async ({ input, ctx }) => {
        try {
            const user = ctx.session.user;
            const hasPermission = await auth.api.userHasPermission({
                body: {
                    userId: user.id,
                    permissions: {
                        "order": ["read"]
                    }
                }
            })

            if (!hasPermission.success) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: "You do not have permission to read orders."
                });
            }

            const rawSessionRole = ctx.session.user.role;
            const isAdmin = hasRole(rawSessionRole, "admin"); // true
            const isMerchant = hasRole(rawSessionRole, "merchant"); // true
            const isUser = hasRole(rawSessionRole, "user");
            const role = isAdmin ? "admin" : isMerchant ? "merchant" : isUser ? "user" : undefined
            if (!role) {
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: "Unable to determine your role.",
                });
            }
            const orderService = new OrderService(ctx.db);
            if (role === 'admin') {
                return orderService.filterOrders(input);
            }
            return orderService.filterOrders(input, role, ctx.session.user.id);

        } catch (error) {
            if (error instanceof TRPCError) {
                throw error;
            }
            const message = error instanceof Error ? error.message : "Unknown error";
            throw new TRPCError({
                code: "INTERNAL_SERVER_ERROR",
                message: `Failed to read orders: ${message}`,
            });
        }
    }),
    createExistingOrderPayment: protectedProcedure
        .input(z.uuid()).mutation(async ({ input, ctx }) => {
            try {
                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        permissions: {
                            "payment": ["create"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to create a order."
                    });
                }
                const rawSessionRole = ctx.session.user.role;
                const isAdmin = hasRole(rawSessionRole, "admin"); // true
                const isMerchant = hasRole(rawSessionRole, "merchant"); // true
                const isUser = hasRole(rawSessionRole, "user");
                const role = isAdmin ? "admin" : isMerchant ? "merchant" : isUser ? "user" : undefined
                if (!role) {
                    throw new TRPCError({
                        code: "NOT_FOUND",
                        message: "Role not found"
                    })
                }
                return await ctx.db.$transaction(async (db) => {
                    const orderService = new OrderService(db);
                    if (role === 'merchant') {
                        return await orderService.createExistingOrderPayment(input, ctx.session.user.id, ctx.session.user.id);
                    }
                    return await orderService.createExistingOrderPayment(input, ctx.session.user.id);
                })
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to create order: ${message}`,
                });


            }
        }),
})

export type OrderRouterOutputs = inferRouterOutputs<typeof orderRouter>;