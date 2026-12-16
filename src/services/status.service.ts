import { DB } from "@/lib/prisma";
import { CreateStatusSchema } from "@/lib/types/status";
import { DocumentService } from "@/services/document.service";
import { TRPCError } from "@trpc/server";



export class StatusService {
    private readonly db: DB;
    private readonly documentService: DocumentService

    constructor(db: DB) {
        this.db = db;
        this.documentService = new DocumentService(db)
    }

    async createStatus(data: CreateStatusSchema, changeById?: string, role?: string) {
        if (role === "merchant") {
            const order = await this.db.order.findUnique({
                where: { id: data.orderId }
            })

            if (!order) {
                throw new TRPCError({
                    code: "NOT_FOUND",
                    message: "Order not Found"
                })
            }

            if (order?.merchantId !== changeById) {
                console.log("merchantId", order?.merchantId)
                console.log("changedById", changeById)
                throw new TRPCError({
                    code: "FORBIDDEN",
                    message: "You have not permission for the operation"
                })
            }
        }
        if (data.document) {
            const createdDocument = await this.documentService.createDocument(data.document)
            const status = await this.db.orderStatusHistory.create({
                data: {
                    orderId: data.orderId,
                    status: data.status,
                    note: data.note,
                    changedById: changeById,
                    documentId: createdDocument.id
                }
            })

            await this.db.order.update({
                where: {
                    id: status.orderId
                },
                data: {
                    status: status.status
                }
            })

            return status;
        }
        const status = await this.db.orderStatusHistory.create({
            data: {
                orderId: data.orderId,
                status: data.status,
                note: data.note,
                changedById: changeById
            }
        })
        await this.db.order.update({
            where: {
                id: status.orderId
            },
            data: {
                status: status.status
            }
        })

        return status;
    }
}