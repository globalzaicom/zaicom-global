import { createTRPCRouter } from "@/server/api/trpc";
import {categoryRouter} from "@/server/api/routers/admin/category";
import { pageRouter } from "@/server/api/routers/admin/page";
import { serviceRouter } from "@/server/api/routers/admin/service";
import { documentRouter } from "@/server/api/routers/admin/document";
import {priceRouter} from "@/server/api/routers/admin/price";
import { orderRouter } from "@/server/api/routers/admin/order";

export const adminRouter = createTRPCRouter({
    category: categoryRouter,
    page:pageRouter,
    service:serviceRouter,
    document:documentRouter,
    price:priceRouter,
    order:orderRouter
});