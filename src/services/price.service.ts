import { DB } from "@/lib/prisma";
import { CreatePriceSchema } from "@/lib/types/price";

export class PriceService {
    private readonly db: DB;

    constructor(db: DB) {
        this.db = db;
    }

    async createPrice(data: CreatePriceSchema, serviceId: string) {
        if (data.isActive) {
            await this.db.price.updateMany({
                where: {
                    serviceId: serviceId,
                    isActive: true
                },
                data: {
                    isActive: false
                }
            })
        }

        return await this.db.price.create({
            data: {
                amount: data.amount,
                commType: data.commType,
                commValue: data.commValue,
                finalPrice: data.finalPrice,
                serviceId: serviceId,
                gstRate:data.gst
            },
        });

    }

    async getCurrentPriceByServiceId(serviceId: string) {
        return await this.db.price.findFirst({
            where: {
                serviceId: serviceId,
                isActive: true
            }
        })
    }

    async getPricesByServiceId(serviceId: string) {
        return await this.db.price.findMany({
            where:{
                serviceId:serviceId
            }
        })
    }

    async markActivePrice(id:string){
        const markActive = await this.db.price.update({
            where:{
                id:id
            },
            data:{
                isActive: true
            }
        })
        await this.db.price.updateMany({
            where: {
                serviceId: markActive.serviceId,
                isActive: true,
                id: { not: id },
            },
            data: {
                isActive: false,
            },
        });

        return markActive;
    }

}

