import { createTRPCRouter, merchantProcedure } from "@/server/api/trpc";
import { createOrderStepMerchantSchema } from "@/lib/types/order";
import { OrderService } from "@/services/order.service";
import { auth } from "@/lib/auth";
import { inferRouterOutputs, TRPCError } from "@trpc/server";
import { roleParser } from "@/lib/helpers/role";
import {z} from "zod";

export const orderRouter = createTRPCRouter({
    createOrder: merchantProcedure
        .input(createOrderStepMerchantSchema).mutation(async ({ input, ctx }) => {
            try {
                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        role: roleParser(user.role),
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

                return await ctx.db.$transaction(async (db)=>{
                    const orderService = new OrderService(db);
                    return await orderService.createOrder(input,ctx.session.user.id);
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