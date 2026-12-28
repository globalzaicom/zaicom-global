import { DB } from "@/lib/prisma";
import { CreateOrderStepAdminSchema } from "@/lib/types/order";
import { DocumentService } from "@/services/document.service";
import { PriceService } from "@/services/price.service";
import { ServiceService } from "@/services/service.service";
import { CheckoutService } from "@/services/checkout.service";
import { TRPCError } from "@trpc/server";
import { CreateDocumentSchema } from "@/lib/types/document";
import { StatusService } from "@/services/status.service";
import { RazorpayService } from "@/services/razorpay.service";
import { generateReceiptNo } from "@/lib/helpers/generate-receipt";
import { PaymentService } from "@/services/payment.service";
import { VerifyPaymentSchema } from "@/lib/types/razorpay";
import { OrderFilterSchema } from "@/lib/types/order";

export class OrderService {
    private readonly db: DB;
    private readonly documentService: DocumentService;
    private readonly serviceService: ServiceService;
    private readonly priceService: PriceService;
    private readonly checkoutService: CheckoutService
    private readonly statusService: StatusService
    private readonly razorpayService: RazorpayService
    private readonly paymentService: PaymentService

    constructor(db: DB) {
        this.db = db;
        this.documentService = new DocumentService(db);
        this.serviceService = new ServiceService(db);
        this.priceService = new PriceService(db);
        this.checkoutService = new CheckoutService(db);
        this.statusService = new StatusService(db);
        this.razorpayService = new RazorpayService();
        this.paymentService = new PaymentService(db);
    }

    async createOrder(data: CreateOrderStepAdminSchema & { role: "merchant" | "user" | "admin", creatorId: string },) {
        const service = await this.serviceService.getServiceById(data.serviceId);
        if (!service) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "service not found"
            })
        }
        if (!service.isActive) {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "service not Active"
            })
        }
        if (service.type === "QUOTATION") {
            if (!data.price) {
                throw new TRPCError({
                    code: "BAD_REQUEST",
                    message: "Price required for quotation services"
                })
            }
            const checkout = await this.checkoutService.createCheckout(data.checkout);
            const order = await this.db.order.create({
                data: {
                    quantity: data.quantity,
                    userId: data.userId,
                    merchantId: data.role === "merchant" ? data.creatorId : data.role === "admin" ? data.merchantId : undefined,
                    serviceId: service.id,
                    baseAmount: data.price.amount,
                    commissionAmount: data.price.commType == "FIXED" ? data.price.commValue : data.price.amount * (data.price.commValue / 100),
                    amount: data.price.finalPrice,
                    gstRate: data.price.gst,
                    checkoutId: checkout.id,
                    createdById: data.creatorId

                }
            })
            await this.createOrderDocuments(data.documents, order.id);
            await this.statusService.createStatus({ orderId: order.id, status: "PLACED" });

            const paymentOrder = await this.razorpayService.createOrder({
                orderId: order.id,
                currency: "INR",
                amount: (data.role === "admin" || data.role === "merchant") ? (data.price.amount + (data.price.amount * (data.price.gst / 100))) * data.quantity : (data.price.finalPrice + data.price.finalPrice * (data.price.gst / 100)) * data.quantity,
                receipt: generateReceiptNo(30),
                userId: data.creatorId,
                name: checkout.fullName,
                email: checkout.email,
                phone: checkout.phone
            })

            await this.paymentService.createPayment({
                userId: data.creatorId,
                orderId: order.id,
                txnId: paymentOrder.id,
                provider: "RAZORPAY",
                currency: "INR",
                amount: (data.role === "admin" || data.role === "merchant") ? (data.price.amount + (data.price.amount * (data.price.gst / 100))) * data.quantity : (data.price.finalPrice + data.price.finalPrice * (data.price.gst / 100)) * data.quantity,
            })

            return {
                order: order,
                payment: paymentOrder,
            }

        }

        const currentPrice = await this.priceService.getCurrentPriceByServiceId(service.id);
        if (!currentPrice) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "price not found"
            })
        }

        const checkout = await this.checkoutService.createCheckout(data.checkout);
        const order = await this.db.order.create({
            data: {
                quantity: data.quantity,
                userId: data.userId,
                merchantId: data.role === "merchant" ? data.creatorId : data.role === "admin" ? data.merchantId : undefined,
                serviceId: service.id,
                priceId: currentPrice.id,
                baseAmount: currentPrice.amount,
                commissionAmount: currentPrice.commType == "FIXED" ? currentPrice.commValue : Number(currentPrice.amount) * (Number(currentPrice.commValue) / 100),
                amount: currentPrice.finalPrice,
                gstRate: currentPrice.gstRate,
                checkoutId: checkout.id,
                createdById: data.creatorId
            }
        })

        await this.createOrderDocuments(data.documents, order.id);
        await this.statusService.createStatus({ orderId: order.id, status: "PLACED" });

        const paymentOrder = await this.razorpayService.createOrder({
            orderId: order.id,
            currency: "INR",
            amount: (data.role === "admin" || data.role === "merchant") ? (Number(currentPrice.amount) + (Number(currentPrice.amount) * Number(currentPrice.gstRate) / 100)) * data.quantity : (Number(currentPrice.finalPrice) + (Number(currentPrice.finalPrice) * Number(currentPrice.gstRate) / 100)) * data.quantity,
            receipt: generateReceiptNo(30),
            userId: data.creatorId,
            name: checkout.fullName,
            email: checkout.email,
            phone: checkout.phone
        })

        await this.paymentService.createPayment({
            userId: data.creatorId,
            orderId: order.id,
            txnId: paymentOrder.id,
            provider: "RAZORPAY",
            currency: "INR",
            amount: (data.role === "admin" || data.role === "merchant") ? (Number(currentPrice.amount) + (Number(currentPrice.amount) * Number(currentPrice.gstRate) / 100)) * data.quantity : (Number(currentPrice.finalPrice) + (Number(currentPrice.finalPrice) * Number(currentPrice.gstRate) / 100)) * data.quantity,
        })

        return {
            order: order,
            payment: paymentOrder,
        }


    }

    async createOrderDocuments(data: CreateDocumentSchema[], orderId: string) {
        const documents = await this.documentService.createDocuments(data);
        return await this.db.orderDocument.createManyAndReturn({
            data: documents.map(doc => ({ orderId: orderId, documentId: doc.id }))
        })

    }

    async verifyPayment(data: VerifyPaymentSchema) {
        const order = await this.getOrderByTxnId(data.txnId);
        if (!order) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "Order not found"
            })
        }
        if (order.status !== "PLACED") {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "Order should be placed first"
            })
        }

        const isPaymentValid = this.razorpayService.verifyPayment(data);
        if (!isPaymentValid) {
            await this.paymentService.updateStatusByTxnId(data.txnId, "FAILED");
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "payment is not valid"
            })
        }
        await this.paymentService.updateStatusByTxnId(data.txnId, "COMPLETED", data.paymentId);
        await this.statusService.createStatus({ orderId: order.id, status: "PAID" });


    }

    async getOrderByTxnId(txnId: string) {
        return await this.db.order.findFirst({
            where: {
                payments: {
                    some: {
                        txnId,
                    },
                },
            }
        });
    }

    async getOrderTotalDetails(id: string, role: string, userId: string) {
        const order = await this.db.order.findUnique({
            where: { id: id },
            include: {
                user: true,
                merchant: true,
                checkout: true,
                service: true,
                history: {
                    include: {
                        document: true,
                        changedBy: true
                    }
                },
                payments: true,
                documents: {
                    include: {
                        document: true
                    }
                }
            }
        })
        if (!order) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "Order not found"
            })
        }
        if ((role === "user" && order.userId !== userId) || (role === "merchant" && order.merchantId !== userId)) {
            throw new TRPCError({
                code: "FORBIDDEN",
                message: "You have no permission for the given order"
            })
        }
        return order;
    }
    async getOrderTotalDetailsOrderNumber(orderNumber: number, role: string, userId: string) {
        const order = await this.db.order.findFirst({
            where: { orderNumber: orderNumber },
            include: {
                user: true,
                merchant: true,
                checkout: true,
                service: true,
                history: {
                    include: {
                        document: true,
                        changedBy: true
                    }
                },
                payments: true,
                documents: {
                    include: {
                        document: true
                    }
                }
            }
        })
        if (!order) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "Order not found"
            })
        }
        if ((role === "user" && order.userId !== userId) || (role === "merchant" && order.merchantId !== userId)) {
            throw new TRPCError({
                code: "FORBIDDEN",
                message: "You have no permission for the given order"
            })
        }
        return order;
    }

    async getOrderDocumentsByOrderId({ orderId, userId, merchantId }: { orderId: string, userId?: string, merchantId?: string }) {
        return await this.db.orderDocument.findMany({
            where: {
                orderId: orderId,
                order: {
                    ...(userId && {
                        userId: userId
                    }),
                    ...(merchantId && {
                        merchantId: merchantId
                    })
                }

            },
            include: {
                document: true
            }
        })
    }

    async getOrderUserDetails({ orderId, userId, merchantId }: { orderId: string, userId?: string, merchantId?: string }) {
        return await this.db.order.findFirst({
            where: {
                id: orderId,
                ...(userId && {
                    userId: userId
                }),
                ...(merchantId && {
                    merchantId: merchantId
                })
            },
            include: {
                user: true
            }
        })

    }
    async getOrderMerchantDetails({ orderId, userId, merchantId }: { orderId: string, userId?: string, merchantId?: string }) {
        return await this.db.order.findFirst({
            where: {
                id: orderId,
                ...(userId && {
                    userId: userId
                }),
                ...(merchantId && {
                    merchantId: merchantId
                })
            },
            include: {
                merchant: true
            }
        })
    }


    async filterOrders(filter: OrderFilterSchema, role?: "user" | "merchant", userId?: string) {
        const { cursor, limit, search } = filter;
        const limitPlusOne = limit ? limit + 1 : 10 + 1;
        const orders = await this.db.order.findMany({
            where: {
                ...(search && {
                    OR: [
                        {
                            service: {
                                name: { contains: search, mode: "insensitive" }
                            }
                        },
                        {
                            service: {
                                slug: { contains: search, mode: "insensitive" }
                            }
                        },
                        {
                            service: {
                                description: { contains: search, mode: "insensitive" }
                            }
                        }
                    ]
                }),
                ...(role && role === "user" && {
                    userId: userId,
                }),
                ...(role && role === "merchant" && {
                    merchantId: userId,
                })
            },
            take: limitPlusOne,
            include: {
                service: true
            },

            ...(cursor && { cursor: { id: cursor } }),
        })
        const hasMore = orders.length > (limitPlusOne - 1);
        let nextCursor: typeof cursor | undefined = undefined;
        if (hasMore) {
            const nextItem = orders.pop();
            nextCursor = nextItem?.id;
        }
        return {
            orders,
            nextCursor,
        };
    }

    async createExistingOrderPayment({ orderId, creatorId, role }: { orderId: string, creatorId: string, role: "user" | "admin" | "merchant" }) {
        const order = await this.db.order.findUnique({
            where: {
                id: orderId,
            },
            include: {
                checkout: true
            }
        })
        if (!order) {
            throw new TRPCError({
                code: "NOT_FOUND",
                message: "order not found"
            })
        }
        if (order.status !== 'PLACED') {
            throw new TRPCError({
                code: "BAD_REQUEST",
                message: "only placed order can initiate payment"
            })
        }

        const paymentOrder = await this.razorpayService.createOrder({
            orderId: order.id,
            currency: "INR",
            amount: (role === "admin" || role === "merchant") ? (Number(order.baseAmount) + (Number(order.baseAmount) * Number(order.gstRate) / 100)) * order.quantity : (Number(order.amount) + (Number(order.amount) * Number(order.gstRate) / 100)) * order.quantity,
            receipt: generateReceiptNo(30),
            userId: creatorId,
            name: order.checkout.fullName,
            email: order.checkout.email,
            phone: order.checkout.phone
        })

        await this.paymentService.createPayment({
            userId:creatorId,
            orderId: order.id,
            txnId: paymentOrder.id,
            provider: "RAZORPAY",
            currency: "INR",
           amount: (role === "admin" || role === "merchant") ? (Number(order.baseAmount) + (Number(order.baseAmount) * Number(order.gstRate) / 100)) * order.quantity : (Number(order.amount) + (Number(order.amount) * Number(order.gstRate) / 100)) * order.quantity,
        })

        return paymentOrder
    }

}