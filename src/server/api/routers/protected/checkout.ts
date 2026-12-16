import {createTRPCRouter, protectedProcedure} from "@/server/api/trpc";
import {CheckoutService} from "@/services/checkout.service";
import {inferRouterOutputs, TRPCError} from "@trpc/server";
import {z} from "zod";
import {auth} from "@/lib/auth";
import {roleParser} from "@/lib/helpers/role";


export const checkoutRouter = createTRPCRouter({
    getCheckoutByOrderId: protectedProcedure
        .input(z.uuid()).query(async ({ input, ctx }) => {
            try {

                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        role: roleParser(user.role),
                        permissions: {
                            "checkout": ["read"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to read checkout."
                    });
                }

                const role = roleParser(ctx.session.user.role);
                if (!role) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "Unable to determine your role.",
                    });
                }

                const payload = role === 'admin' ? { orderId: input } : role === 'merchant' ? { orderId: input, merchantId: ctx.session.user.id } : { orderId: input, userId: ctx.session.user.id }

                const checkoutService = new CheckoutService(ctx.db);
                return await checkoutService.getCheckoutByOrderId(payload);
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to read checkout: ${message}`,
                });


            }
        }),
})

export type CheckoutRouterOutputs = inferRouterOutputs<typeof checkoutRouter>;