import { createTRPCRouter } from "@/server/api/trpc";
import { orderRouter } from "@/server/api/routers/merchant/order";

export const merchantRouter = createTRPCRouter({
   order:orderRouter
});