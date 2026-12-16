import { createTRPCRouter } from "@/server/api/trpc";
import { orderRouter } from "@/server/api/routers/protected/order";

export const protectedRouter = createTRPCRouter({
    order:orderRouter
});