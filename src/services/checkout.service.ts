import { DB } from "@/lib/prisma";
import { CreateCheckoutSchema } from "@/lib/types/checkout";



export class CheckoutService {
    private readonly db: DB;

    constructor(db: DB) {
        this.db = db;
    }

    async createCheckout(data: CreateCheckoutSchema) {
        return await this.db.checkoutDetail.create({
            data: {
                fullName: data.fullName,
                email: data.email,
                phone: data.phone,
                addressLine1: data.addressLine1,
                addressLine2: data.addressLine2,
                city: data.city,
                state: data.state,
                pincode: data.pincode,
                country: data.country,
                companyName: data.companyName,
                gstin: data.gstin,
                notes: data.notes
            }
        })
    }

    async getCheckoutByOrderId({ orderId, userId, merchantId }: { orderId: string, userId?: string, merchantId?: string }) {
        return await this.db.checkoutDetail.findFirst({
            where: {
                order: {
                    id: orderId,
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