import { Data } from "@puckeditor/core";
import { z } from "zod";

export const infiniteScrollSchema = z.object({
    limit: z.number().min(1).max(100).nullish(),

    cursor: z.string().nullish(), // <-- "cursor" needs to exist, but can be any type

    direction: z.enum(['forward', 'backward']), // optional, useful for bi-directional query
})

export type InfiniteScrollSchema = z.infer<typeof infiniteScrollSchema>;

export const path = z.string().trim().regex(/^\/(?:[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*)?$/, {
    message: "Invalid route path. Must start with '/' and use valid path segments.",
  })

export const createPageSchema = z.object({
    path: path,
  document: z.custom<Data>((val) => val != null && typeof val === "object", {
    message: "Document cannot be null.",
  }),
})

export type CreatePageSchema = z.infer<typeof createPageSchema>
