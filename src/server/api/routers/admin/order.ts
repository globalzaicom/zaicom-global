import { createTRPCRouter, merchantProcedure } from "@/server/api/trpc";
import { createOrderStepAdminSchema } from "@/lib/types/order";
import { OrderService } from "@/services/order.service";
import { auth } from "@/lib/auth";
import { inferRouterOutputs, TRPCError } from "@trpc/server";
import { hasRole } from "@/lib/helpers/role";

export const orderRouter = createTRPCRouter({
    createOrder: merchantProcedure
        .input(createOrderStepAdminSchema).mutation(async ({ input, ctx }) => {
            try {
                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        permissions: {
                            "order": ["create"]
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
                    return await orderService.createOrder({ ...input, creatorId: ctx.session.user.id, role: role });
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