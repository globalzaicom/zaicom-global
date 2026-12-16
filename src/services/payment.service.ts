import { DB } from "@/lib/prisma";
import { CreatePaymentSchema } from "@/lib/types/payment";
import { PaymentStatus } from "@/generated/prisma/enums";

export class PaymentService {
    private readonly db: DB;

    constructor(db: DB) {
        this.db = db;
    }

    async createPayment(data: CreatePaymentSchema) {
        return await this.db.payment.create({
            data: {
                userId: data.userId,
                orderId: data.orderId,
                amount: data.amount,
                txnId: data.txnId,
                provider: data.provider
            }
        })
    }

    async updateStatusByTxnId(txnId: string, status: PaymentStatus, paymentProviderId?: string, refundedAmount?: number) {
        if (status === "COMPLETED") {
            return await this.db.payment.update({
                where: {
                    txnId: txnId,
                    status: "PENDING"
                },
                data: { status: status, paidAt: new Date(), providerPaymentId: paymentProviderId }
            })
        }
        else if (status === "REFUNDED") {

            return await this.db.payment.update({
                where: {
                    txnId: txnId,
                    status: "COMPLETED",
                    amount: {
                        lte: refundedAmount
                    }
                },
                data: { status: status, refundedAt: new Date(), refundedAmount: refundedAmount }
            })

        }
        else if (status === "FAILED") {

            return await this.db.payment.update({
                where: {
                    txnId: txnId,
                    status: "PENDING",
                },
                data: { status: status }
            })

        }
        else {
            throw new Error("You can't update payment as pending");
        }
    }

    async getPaymentsByOrderId({ orderId, userId, merchantId }: { orderId: string, userId?: string, merchantId?: string }) {
        return await this.db.payment.findMany({
            where: {
                orderId:orderId,
                order: {
                    ...(userId && {
                        userId: userId
                    }),
                    ...(merchantId && {
                        merchantId: merchantId
                    })
                }
            }
        })
    }

}