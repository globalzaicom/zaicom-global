import {adminProcedure, createTRPCRouter} from "@/server/api/trpc";
import {createPageSchema} from "@/lib/types/page";
import {PageService} from "@/services/page.service";
import {auth} from "@/lib/auth";
import {inferRouterOutputs, TRPCError} from "@trpc/server";
import {roleParser} from "@/lib/helpers/role";

export const pageRouter = createTRPCRouter({
    createPage: adminProcedure
        .input(createPageSchema).mutation(async ({ input, ctx }) => {
            try {
                const user = ctx.session.user;
                const hasPermission = await auth.api.userHasPermission({
                    body: {
                        userId: user.id,
                        role: roleParser(user.role),
                        permissions: {
                            "page": ["create"]
                        }
                    }
                })

                if (!hasPermission.success) {
                    throw new TRPCError({
                        code: "FORBIDDEN",
                        message: "You do not have permission to create a page."
                    });
                }

                const pageService = new PageService(ctx.db)
                return await pageService.createPage(input);
            } catch (error) {
                
                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to create page: ${message}`,
                });


            }
        }),
})

export type PageRouterOutputs = inferRouterOutputs<typeof pageRouter>;