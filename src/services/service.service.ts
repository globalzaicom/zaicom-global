import { DB } from "@/lib/prisma";
import { CreateServiceSchema, FilterServiceSchema,EditServiceSchema } from "@/lib/types/service";

export class ServiceService {
    private readonly db: DB;

    constructor(db: DB) {
        this.db = db;
    }

    async createService(data: CreateServiceSchema) {
        return await this.db.service.create({
            data: {
                name: data.name,
                slug: data.slug,
                description: data.description,
                categoryId: data.categoryId,
                type:data.type
            },
        });
    }

    async getServices(filter: FilterServiceSchema) {
        const { search, cursor, limit, categoryId, slug,isActive,type } = filter;
        const limitPlusOne = limit ? limit + 1 : 10 + 1;
        const services = await this.db.service.findMany({
            where: {
                ...(search && {
                    OR: [
                        { name: { contains: search, mode: "insensitive" } },
                        { description: { contains: search, mode: "insensitive" } },
                        { slug: { contains: search, mode: "insensitive" } },
                    ],
                }),
                ...(categoryId && {
                    category:{
                        id: categoryId,
                    }
                }),
                ...(slug && {
                    category:{
                        slug: slug,
                    }
                }),
                ...(isActive&&{
                        isActive:isActive
                }),
                ...(type&&{
                    type:type
                })

            },
            take: limitPlusOne,

            ...(cursor && { cursor: { id: cursor } }),
        })
        const hasMore = services.length > (limitPlusOne - 1);
        let nextCursor: typeof cursor | undefined = undefined;
        if (hasMore) {
            const nextItem = services.pop();
            nextCursor = nextItem?.id;
        }
        return {
            services,
            nextCursor,
        };
    }

    async getServiceById(id: string) {
        return await this.db.service.findUnique({
            where: { id },
        });
    }

    async getServiceBySlug(slug: string) {
        return await this.db.service.findFirst({
            where: {
                slug: slug
            }
        })
    }

    async getServiceDetailsBySlug(slug: string) {
        return await this.db.service.findFirst({
            where: {
                slug: slug
            },
            include: {
                prices: true,
                documentRequirements: true
            }
        })
    }

    async deleteService(id: string) {
        return await this.db.service.delete({
            where:{
                id:id
            }
        })
    }

    async deActiveService(id: string) {
        return await this.db.service.update({
            where:{
                id:id
            },
            data:{
                isActive:false
            }
        })
    }
    async activateService(id: string) {
        return await this.db.service.update({
            where:{
                id:id
            },
            data:{
                isActive:true
            }
        })
    }

    async updateService(data: EditServiceSchema) {
        return await this.db.service.update({
            where:{
                id:data.id
            },
            data:{
                description:data.description,
                slug:data.slug,
                name:data.name,
                categoryId:data.categoryId,
            }
        })
    }
}