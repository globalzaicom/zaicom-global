import { DB } from "@/lib/prisma";
import { FilterUsersSchema } from "@/lib/types/user";

export class UserService {
    private readonly db: DB;
    constructor(db: DB) {
        this.db = db;
    }

    async getUsers(filter: FilterUsersSchema, userId?: string) {
        const { search, cursor, limit, role } = filter;
        const limitPlusOne = limit ? limit + 1 : 10 + 1;

        const users = await this.db.user.findMany({
            where: {
                ...(search && {
                    OR: [
                        { name: { contains: search, mode: "insensitive" } },
                        { email: { contains: search, mode: "insensitive" } },
                        { username: { contains: search, mode: "insensitive" } }
                    ]
                }),
                ...(userId && {
                    id: { not: userId },
                }),
                ...(role && {
                    role: role
                })
            },
            take: limitPlusOne,

            ...(cursor && { cursor: { id: cursor } }),
        })
        const hasMore = users.length > (limitPlusOne - 1);
        let nextCursor: typeof cursor | undefined = undefined;
        if (hasMore) {
            const nextItem = users.pop();
            nextCursor = nextItem?.id;
        }
        return {
            users,
            nextCursor,
        };
    }
}