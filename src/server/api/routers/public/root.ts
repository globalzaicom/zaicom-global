import { createTRPCRouter } from "@/server/api/trpc";
import { categoryRouter } from "@/server/api/routers/public/category";
import { pageRouter } from "@/server/api/routers/public/page";
import { serviceRouter } from "@/server/api/routers/public/service";
import { documentRouter } from "@/server/api/routers/public/document";
import { priceRouter } from "@/server/api/routers/public/price";
import { callbackRouter } from "@/server/api/routers/public/callback";

export const publicRouter = createTRPCRouter({
    category: categoryRouter,
    page: pageRouter,
    service:serviceRouter,
    document:documentRouter,
    price:priceRouter,
    callback:callbackRouter
});