
import { createCallerFactory, createTRPCRouter } from "@/server/api/trpc";
import { publicRouter } from "@/server/api/routers/public/root";
import { adminRouter } from "@/server/api/routers/admin/root";
import { merchantRouter } from "@/server/api/routers/merchant/root";
import { userRouter } from "@/server/api/routers/user/root";
import { protectedRouter } from "@/server/api/routers/protected/root";
import { adminMerchantRouter } from "@/server/api/routers/admin-merchant/root";
/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
    public: publicRouter,
    admin: adminRouter,
    merchant: merchantRouter,
    user: userRouter,
    protected: protectedRouter,
    adminMerchant:adminMerchantRouter
});

// export type definition of API
export type AppRouter = typeof appRouter;

/**
 * Create a server-side caller for the tRPC API.
 * @example
 * const trpc = createCaller(createContext);
 * const res = await trpc.post.all();
 *       ^? Post[]
 */
export const createCaller = createCallerFactory(appRouter);
