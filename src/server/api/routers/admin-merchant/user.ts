import {adminMerchantProcedure, createTRPCRouter} from "@/server/api/trpc";
import {filterUsersSchema} from "@/lib/types/user";
import {inferRouterOutputs, TRPCError} from "@trpc/server";
import {UserService} from "@/services/user.service";
import {auth} from "@/lib/auth";
import {roleParser} from "@/lib/helpers/role";

export const userRouter = createTRPCRouter({
    filterUsers: adminMerchantProcedure
        .input(filterUsersSchema)
        .query(async ({ input, ctx }) => {
            try {
                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        role: roleParser(user.role),
                        permissions: {
                            "user": ["list"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to list users."
                    });
                }
                const userService = new UserService(ctx.db);
                return await userService.getUsers(input, ctx.session.user.id);
            } catch (error) {
                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to fetch users: ${message}`,
                });
            }
        }),

})

export type UserRouterOutputs = inferRouterOutputs<typeof userRouter>;