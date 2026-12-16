import { DB } from "@/lib/prisma";
import { CreateOrderSchema, VerifyPaymentSchema } from "@/lib/types/razorpay";
import Razorpay from "razorpay";
import { createHmac } from "crypto";

export class RazorpayService {
    private readonly razorpay: Razorpay | undefined;

    constructor() {
        const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
        const keySecret = process.env.RAZORPAY_KEY_SECRET
        if (keyId && keySecret) {
            this.razorpay = new Razorpay({
                key_id: keyId,
                key_secret: keySecret
            })
        }
    }

    async createOrder(data: CreateOrderSchema) {
        if (!this.razorpay) {
            throw new Error("Razorpay not configured");
        }
        return await this.razorpay.orders.create({
            amount: data.amount * 100,
            currency: data.currency,
            receipt: data.receipt,
            notes: {
                userId: data.userId,
                orderId: data.orderId,
                name: data.name,
                email: data.email,
                phone: data.phone
            }
        })

    }

    verifyPayment(data: VerifyPaymentSchema) {
        const secret = process.env.RAZORPAY_KEY_SECRET;
        if (!secret) {
            throw new Error("Razorpay not configured")
        }
        const { paymentId, txnId, signature } = data

        const generatedSignature = createHmac("sha256", secret)
            .update(`${txnId}|${paymentId}`)
            .digest("hex");
        return generatedSignature === signature
    }
}