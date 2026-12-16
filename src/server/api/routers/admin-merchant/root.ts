import { createTRPCRouter } from "@/server/api/trpc";
import { userRouter } from "@/server/api/routers/admin-merchant/user";
import { statusRouter } from "@/server/api/routers/admin-merchant/status";

export const adminMerchantRouter = createTRPCRouter({
   user:userRouter,
   status:statusRouter
});