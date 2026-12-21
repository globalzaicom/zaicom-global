import { DB } from "@/lib/prisma";
import { CreateDocumentSchema, CreateDocumentRequirementSchema } from "@/lib/types/document";


export class DocumentService {
    private readonly db: DB;

    constructor(db: DB) {
        this.db = db;
    }

    async createDocument(data: CreateDocumentSchema) {
        return await this.db.document.create({
            data: {
                name: data.name,
                key: data.key,
                fileName: data.fileName,
                mimeType: data.mimeType,
                sizeBytes: data.sizeBytes,
                url: data.url,
            },
        });
    }

    async createDocuments(data: CreateDocumentSchema[]) {
        return await this.db.document.createManyAndReturn({
            data: data
        });
    }
    async createDocumentRequirement(data: CreateDocumentRequirementSchema, serviceId: string) {
        return await this.db.documentRequirement.create({
            data: {
                name: data.name,
                mimeType: data.mimeType,
                isRequired: data.required,
                description: data.description,
                serviceId: serviceId,
                maxSizeBytes:data.maxSizeBytes

            },
        });
    }

    async createManyDocumentRequirement(data: CreateDocumentRequirementSchema[], serviceId: string) {
        return await this.db.documentRequirement.createMany({
            data: data.map(item => ({
                name: item.name,
                mimeType: item.mimeType,
                isRequired: item.required,
                description: item.description,
                serviceId: serviceId,
                maxSizeBytes:item.maxSizeBytes
            }))
        })
    }
    async getRequiredDocumentsByServiceId(serviceId: string) {
        return await this.db.documentRequirement.findMany({
            where: {
                serviceId: serviceId
            }
        })
    }

    async getRequiredDocumentsBySlug(slug:string){
        return await this.db.documentRequirement.findMany({
            where:{
                service:{
                    slug:slug
                }
            }
        })
    }

    async deleteRequiredDocument(id:string){
        return await this.db.documentRequirement.delete({
            where:{
                id:id
            }
        })
    }

}