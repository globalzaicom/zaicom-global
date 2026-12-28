import { DB } from "@/lib/prisma";
import {CreateCallbackSchema} from "@/lib/types/callback";

export class CallbackService {
    private readonly db: DB;

    constructor(db: DB) {
        this.db = db;
    }

    async createCallback(data:CreateCallbackSchema,userId?:string){
        return await this.db.callbackRequest.create({
            data:{
                reason:data.reason,
                name:data.name,
                phone:data.phone,
                email:data.email,
                businessName:data.businessName,
                message:data.message,
                preferredAt:data.preferredAt,
                requesterId:userId,
                serviceId:data.serviceId,
                orderId:data.orderId,
            }
        })
    }

}

