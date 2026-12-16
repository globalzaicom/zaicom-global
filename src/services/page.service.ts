import { DB } from "@/lib/prisma";
import { CreatePageSchema } from "@/lib/types/page";


export class PageService {
    private readonly db: DB;

    constructor(db: DB) {
        this.db = db;
    }

    async createPage(data: CreatePageSchema) {
        return await this.db.page.upsert({
            where: { path: data.path },
            update: { document: data.document },
            create: { path: data.path, document: data.document },
        });
    }

    async getPageByPath(path: string) {
        return await this.db.page.findFirst({
            where: {
                path: path
            }
        })
    }
}