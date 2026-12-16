import { createTRPCRouter } from "@/server/api/trpc";
import { orderRouter } from "@/server/api/routers/user/order";

export const userRouter = createTRPCRouter({
    order:orderRouter
});