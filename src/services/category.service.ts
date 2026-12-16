import { DB } from "@/lib/prisma";
import { CreateCategorySchema, FilterCategoriesSchema,UpdateCategorySchema } from "@/lib/types/category";

export class CategoryService {
    private readonly db: DB;

    constructor(db: DB) {
        this.db = db;
    }

    async createCategory(data: CreateCategorySchema) {
        
        return await this.db.category.create({
            data: {
                name: data.name,
                description: data.description,
                parentId: data.parentId,
                slug: data.slug,
            },
        });

    }

    async getCategories(filter: FilterCategoriesSchema) {
        const { search, cursor, limit} = filter;
        const limitPlusOne = limit ? limit + 1 : 10 + 1;

        const categories = await this.db.category.findMany({
            where: {
                ...(search && {
                    OR: [
                        { name: { contains: search, mode: "insensitive" } },
                        { description: { contains: search, mode: "insensitive" } },
                        { slug: { contains: search, mode: "insensitive" } },
                    ],
                }),

            },
            take: limitPlusOne,

            ...(cursor && { cursor: { id: cursor} }),
        });

        const hasMore = categories.length > (limitPlusOne - 1);
        let nextCursor: typeof cursor | undefined = undefined;
        if (hasMore) {
           const nextItem = categories.pop();
            nextCursor = nextItem?.id;
        }
        return {
            categories,
            nextCursor,
        };

    }

    async getCategoryBySlug(slug:string){
        return await this.db.category.findFirst({
            where:{
                slug:slug
            }
        })
    }

    async deleteCategory(id:string) {
        return await this.db.category.delete({
            where:{
                id:id
            }
        })
    }

    async updateCategory(data: UpdateCategorySchema) {
        return await this.db.category.update({
            where:{
                id:data.id
            },
            data:{
                name: data.name,
                description: data.description,
                slug: data.slug,
                parentId: data.parentId,
            }
        })
    }
}

