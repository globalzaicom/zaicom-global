import { createTRPCRouter, adminMerchantProcedure } from "@/server/api/trpc";
import { StatusService } from "@/services/status.service";
import { inferRouterOutputs, TRPCError } from "@trpc/server";
import { auth } from "@/lib/auth";
import { hasRole } from "@/lib/helpers/role";
import { createStatusSchema } from "@/lib/types/status";


export const statusRouter = createTRPCRouter({
    createStatus: adminMerchantProcedure
        .input(createStatusSchema).mutation(async ({ input, ctx }) => {
            try {

                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        permissions: {
                            "status": ["create"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to create status."
                    });
                }

                const rawSessionRole = ctx.session.user.role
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

                return await ctx.db.$transaction(async (db) => {
                    const statusService = new StatusService(db);
                    return await statusService.createStatus(input, ctx.session.user.id, role);
                })
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to create status: ${message}`,
                });


            }
        }),
})

export type StatusRouterOutputs = inferRouterOutputs<typeof statusRouter>;