import {createTRPCRouter, publicProcedure} from "@/server/api/trpc";
import {filterServiceSchema} from "@/lib/types/service";
import {ServiceService} from "@/services/service.service";
import {inferRouterOutputs, TRPCError} from "@trpc/server";
import {z} from "zod";

export const serviceRouter = createTRPCRouter({
        filterServices: publicProcedure
        .input(filterServiceSchema)
        .query(async ({ input, ctx }) => {
            try {
                const serviceService = new ServiceService(ctx.db);
                return await serviceService.getServices(input);
            } catch (error) {
                
                if (error instanceof TRPCError) {
                    throw error;
                }
                const message = error instanceof Error ? error.message : "Unknown error";
                throw new TRPCError({
                    code: "INTERNAL_SERVER_ERROR",
                    message: `Failed to fetch services: ${message}`,
                });
            }
        }),

       getServiceBySlug:publicProcedure
               .input(z.string())
               .query(async ({ input, ctx }) => {
                   try {
                       const serviceService = new ServiceService(ctx.db);
                       return await serviceService.getServiceBySlug(input);
                   } catch (error) {
                      
                       if (error instanceof TRPCError) {
                           throw error;
                       }
                       const message = error instanceof Error ? error.message : "Unknown error";
                       throw new TRPCError({
                           code: "INTERNAL_SERVER_ERROR",
                           message: `Failed to fetch service: ${message}`,
                       });
                   }
               }),
})

export type ServiceRouterOutputs = inferRouterOutputs<typeof serviceRouter>;