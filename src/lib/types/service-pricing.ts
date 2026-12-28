import {
  createServiceStepSchema,
  type CreateServiceStepSchema,
} from "@/lib/types/service";

export function requiresPrice(type: CreateServiceStepSchema["service"]["type"]) {
  return type !== "QUOTATION";
}

export const serviceSubmissionSchema = createServiceStepSchema
  .refine(
    ({ service, price }) => !requiresPrice(service.type) || price !== undefined,
    { path: ["price"], message: "A price is required for flat and quantity services." }
  )
  .transform(({ service, documents, price }) =>
    requiresPrice(service.type)
      ? { service, documents, price }
      : { service, documents }
  );