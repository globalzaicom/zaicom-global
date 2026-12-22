"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "@tanstack/react-form";
import { Dialog } from "@base-ui/react/dialog";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, X } from "lucide-react";
import slugify from "slugify";

import { useTRPC } from "@/trpc/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    updateCategorySchema,
    type UpdateCategorySchema,
} from "@/lib/types/category";

export interface EditableCategory {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    parentId?: string | null;
}

interface EditCategoryDialogProps {
    category: EditableCategory | null;
    onOpenChange: (open: boolean) => void;
    onSuccess?: () => void;
}

function normalizeSlug(value: string): string {
    return slugify(value, { lower: true, strict: true });
}

function getZodFieldError(
    schemaField:
        | {
              safeParse: (val: unknown) => {
                  success: boolean;
                  error?: { issues?: Array<{ message?: string }> };
              };
          }
        | undefined,
    value: unknown
): string | undefined {
    if (!schemaField) return undefined;
    const result = schemaField.safeParse(value);
    if (result.success) return undefined;
    return result.error?.issues?.[0]?.message || "Invalid value.";
}

const MAX_DESCRIPTION_CHARS = 250;

export function EditCategoryDialog({
    category,
    onOpenChange,
    onSuccess,
}: EditCategoryDialogProps) {
    const trpc = useTRPC();
    const queryClient = useQueryClient();
    const [serverError, setServerError] = useState<string | null>(null);
    const slugTouchedRef = useRef(false);

    const updateCategoryMutation = useMutation(
        trpc.admin.category.updateCategory.mutationOptions({
            onSuccess: async () => {
                setServerError(null);
                await queryClient.invalidateQueries({
                    queryKey: trpc.public.category.filterCategories.infiniteQueryKey(),
                });
                if (onSuccess) {
                    onSuccess();
                }
                onOpenChange(false);
            },
            onError: (err) => {
                setServerError(err.message || "Failed to update category.");
            },
        })
    );

    const form = useForm({
        defaultValues: {
            id: category?.id ?? "",
            name: category?.name ?? "",
            slug: category?.slug ?? "",
            description: category?.description ?? null,
            parentId: category?.parentId ?? undefined,
        } satisfies UpdateCategorySchema,
        validators: {
            onSubmit: ({ value }) => {
                const trimmedName = value.name?.trim();
                const normalizedSlug = value.slug ? normalizeSlug(value.slug) : undefined;
                const trimmedDescription =
                    typeof value.description === "string"
                        ? value.description.trim() || null
                        : null;

                const candidate: UpdateCategorySchema = {
                    id: category?.id ?? value.id,
                    name: trimmedName || undefined,
                    slug: normalizedSlug || undefined,
                    description: trimmedDescription,
                    parentId: value.parentId,
                };

                const parsed = updateCategorySchema.safeParse(candidate);
                if (!parsed.success) {
                    return (
                        parsed.error.issues[0]?.message ||
                        "Please check the category fields."
                    );
                }
                return undefined;
            },
        },
        onSubmit: async ({ value }) => {
            if (!category) return;
            setServerError(null);

            const trimmedName = value.name?.trim();
            const normalizedSlug = value.slug ? normalizeSlug(value.slug) : undefined;
            const trimmedDescription =
                typeof value.description === "string"
                    ? value.description.trim() || null
                    : null;

            const payload = updateCategorySchema.parse({
                id: category.id,
                name: trimmedName || undefined,
                slug: normalizedSlug || undefined,
                description: trimmedDescription,
                parentId: value.parentId,
            });

            await updateCategoryMutation.mutateAsync(payload);
        },
    });

    useEffect(() => {
        slugTouchedRef.current = false;
        form.reset({
            id: category?.id ?? "",
            name: category?.name ?? "",
            slug: category?.slug ?? "",
            description: category?.description ?? null,
            parentId: category?.parentId ?? undefined,
        });
    }, [category, form]);

    const isSubmitting = updateCategoryMutation.isPending;

    return (
        <Dialog.Root
            open={Boolean(category)}
            onOpenChange={(open) => {
                if (!open && !isSubmitting) {
                    setServerError(null);
                    onOpenChange(false);
                }
            }}
        >
            <Dialog.Portal>
                <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px]" />
                <Dialog.Popup className="bg-background fixed top-1/2 left-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border p-6 shadow-lg">
                    <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                            <Dialog.Title className="text-base font-semibold">
                                Edit Category
                            </Dialog.Title>
                            <Dialog.Description className="text-muted-foreground text-xs">
                                Update the category name, slug, or description.
                            </Dialog.Description>
                        </div>
                        <Dialog.Close
                            aria-label="Close edit dialog"
                            disabled={isSubmitting}
                            className="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors"
                        >
                            <X className="h-4 w-4" />
                        </Dialog.Close>
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            void form.handleSubmit();
                        }}
                        className="mt-4 space-y-4"
                    >
                        <form.Field
                            name="name"
                            validators={{
                                onChange: ({ value }) => {
                                    const trimmed = (value ?? "").trim();
                                    if (!trimmed) return "Category name is required.";
                                    return getZodFieldError(
                                        updateCategorySchema.shape.name,
                                        trimmed
                                    );
                                },
                            }}
                        >
                            {(field) => (
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor={field.name}
                                        className="text-foreground text-xs font-medium"
                                    >
                                        Name
                                    </label>
                                    <Input
                                        id={field.name}
                                        name={field.name}
                                        value={field.state.value ?? ""}
                                        onBlur={field.handleBlur}
                                        onChange={(e) => {
                                            const nextName = e.target.value;
                                            field.handleChange(nextName);
                                            if (!slugTouchedRef.current) {
                                                form.setFieldValue("slug", normalizeSlug(nextName));
                                            }
                                        }}
                                        placeholder="Category name"
                                        disabled={isSubmitting}
                                    />
                                    {field.state.meta.errors.length > 0 && (
                                        <p className="text-destructive text-xs font-medium">
                                            {String(field.state.meta.errors[0])}
                                        </p>
                                    )}
                                </div>
                            )}
                        </form.Field>

                        <form.Field
                            name="slug"
                            validators={{
                                onChange: ({ value }) => {
                                    const normalized = normalizeSlug(value ?? "");
                                    if (!normalized) return "Category slug is required.";
                                    if (!/^[a-z0-9-]+$/.test(normalized)) {
                                        return "Slug can only contain lowercase letters, numbers, and hyphens.";
                                    }
                                    return getZodFieldError(
                                        updateCategorySchema.shape.slug,
                                        normalized
                                    );
                                },
                            }}
                        >
                            {(field) => (
                                <div className="space-y-1.5">
                                    <label
                                        htmlFor={field.name}
                                        className="text-foreground text-xs font-medium"
                                    >
                                        Slug
                                    </label>
                                    <Input
                                        id={field.name}
                                        name={field.name}
                                        value={field.state.value ?? ""}
                                        onBlur={field.handleBlur}
                                        onChange={(e) => {
                                            slugTouchedRef.current = true;
                                            field.handleChange(e.target.value);
                                        }}
                                        placeholder="category-slug"
                                        disabled={isSubmitting}
                                    />
                                    {field.state.meta.errors.length > 0 && (
                                        <p className="text-destructive text-xs font-medium">
                                            {String(field.state.meta.errors[0])}
                                        </p>
                                    )}
                                </div>
                            )}
                        </form.Field>

                        <form.Field
                            name="description"
                            validators={{
                                onChange: ({ value }) => {
                                    const trimmed = (value ?? "").trim();
                                    if (!trimmed) return undefined;
                                    if (trimmed.length > MAX_DESCRIPTION_CHARS) {
                                        return `Description must be ${MAX_DESCRIPTION_CHARS} characters or fewer.`;
                                    }
                                    return getZodFieldError(
                                        updateCategorySchema.shape.description,
                                        trimmed
                                    );
                                },
                            }}
                        >
                            {(field) => {
                                const charCount = (field.state.value ?? "").length;

                                return (
                                    <div className="space-y-1.5">
                                        <div className="flex items-center justify-between">
                                            <label
                                                htmlFor={field.name}
                                                className="text-foreground text-xs font-medium"
                                            >
                                                Description
                                            </label>
                                            <span
                                                className={`text-xs tabular-nums ${
                                                    charCount >= MAX_DESCRIPTION_CHARS
                                                        ? "font-medium text-destructive"
                                                        : "text-muted-foreground"
                                                }`}
                                            >
                                                {charCount}/{MAX_DESCRIPTION_CHARS}
                                            </span>
                                        </div>
                                        <Textarea
                                            id={field.name}
                                            name={field.name}
                                            value={field.state.value ?? ""}
                                            onBlur={field.handleBlur}
                                            onChange={(e) => field.handleChange(e.target.value)}
                                            placeholder="Optional category description"
                                            rows={3}
                                            maxLength={MAX_DESCRIPTION_CHARS}
                                            disabled={isSubmitting}
                                        />
                                        {field.state.meta.errors.length > 0 && (
                                            <p className="text-destructive text-xs font-medium">
                                                {String(field.state.meta.errors[0])}
                                            </p>
                                        )}
                                    </div>
                                );
                            }}
                        </form.Field>

                        <form.Subscribe selector={(state) => state.errorMap.onSubmit}>
                            {(submitError) =>
                                submitError ? (
                                    <p className="text-destructive text-xs font-medium">
                                        {String(submitError)}
                                    </p>
                                ) : null
                            }
                        </form.Subscribe>

                        {serverError && (
                            <p className="text-destructive text-xs font-medium">
                                {serverError}
                            </p>
                        )}

                        <div className="flex justify-end gap-2 pt-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isSubmitting}
                                onClick={() => onOpenChange(false)}
                            >
                                Cancel
                            </Button>
                            <form.Subscribe
                                selector={(state) => [state.canSubmit, state.isSubmitting]}
                            >
                                {([canSubmit, isFormSubmitting]) => (
                                    <Button
                                        type="submit"
                                        size="sm"
                                        disabled={!canSubmit || isSubmitting || isFormSubmitting}
                                    >
                                        {isSubmitting || isFormSubmitting ? (
                                            <>
                                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                                Saving...
                                            </>
                                        ) : (
                                            "Save Changes"
                                        )}
                                    </Button>
                                )}
                            </form.Subscribe>
                        </div>
                    </form>
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    );
}