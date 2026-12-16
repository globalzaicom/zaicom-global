"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import slugify from "slugify";
import { Link2, Loader2, Plus, Sparkles, Toolbox, X } from "lucide-react";

import { useTRPC } from "@/trpc/client";
import { CategoryCombobox } from "@/components/combobox/category-combobox";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
} from "@/components/ui/card";
import {
    Field,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupText,
    InputGroupTextarea,
} from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/toast";
import { editServiceSchema, type EditServiceSchema } from "@/lib/types/service";

interface EditServiceFormDialogProps {
    id: string;
    slug: string;
    description: string | null;
    name: string;
    categoryId: string | null;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    onSuccess?: () => void;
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

function toFieldErrors(
    errors: unknown[] | undefined
): Array<{ message?: string } | undefined> {
    if (!errors?.length) return [];
    return errors.map((err) => {
        if (!err) return undefined;
        if (typeof err === "string") return { message: err };
        if (typeof err === "object" && "message" in err) {
            return { message: String((err as { message?: unknown }).message ?? "") };
        }
        return { message: String(err) };
    });
}

export function EditServiceFormDialog({
                                          id,
                                          slug,
                                          description,
                                          name,
                                          categoryId,
                                          open,
                                          onOpenChange,
                                          onSuccess,
                                      }: EditServiceFormDialogProps) {
    const trpc = useTRPC();
    const queryClient = useQueryClient();

    const [internalOpen, setInternalOpen] = useState(false);
    const dialogOpen = open ?? internalOpen;
    const setDialogOpen = onOpenChange ?? setInternalOpen;

    const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    const defaultValues: EditServiceSchema = {
        id,
        name,
        slug,
        description: description ?? null,
        categoryId: categoryId ?? undefined,
    };

    const editServiceMutation = useMutation(
        trpc.admin.service.updateService.mutationOptions({
            onSuccess: async () => {
                await queryClient.invalidateQueries({
                    queryKey: trpc.public.service.filterServices.infiniteQueryKey(),
                });
                if (onSuccess) {
                    onSuccess();
                }
            },
        })
    );

    const form = useForm({
        defaultValues,
        validators: {
            onChange: editServiceSchema,
        },
        onSubmit: async ({ value }) => {
            const trimmedName = value.name?.trim();
            const normalizedSlug = value.slug
                ? slugify(value.slug, { lower: true, strict: true })
                : undefined;
            const trimmedDescription =
                typeof value.description === "string"
                    ? value.description.trim() || null
                    : null;
            const nextCategoryId = value.categoryId?.trim() || undefined;

            const candidate: EditServiceSchema = {
                id,
                name: trimmedName || undefined,
                slug: normalizedSlug || undefined,
                description: trimmedDescription,
                categoryId: nextCategoryId,
            };

            const parsed = editServiceSchema.safeParse(candidate);
            if (!parsed.success) {
                const firstIssue = parsed.error.issues[0];
                const fieldPath = firstIssue?.path?.join(".") || "form";
                setSubmitError(`${fieldPath}: ${firstIssue?.message ?? "Invalid input"}`);
                return;
            }

            setSubmitError(null);

            try {
                await toast.promise(editServiceMutation.mutateAsync(parsed.data), {
                    loading: "Updating service...",
                    success: "Service updated successfully!",
                    error: (err) => `Failed to update service: ${err.message}`,
                });

                setIsSlugManuallyEdited(false);
                setSubmitError(null);
                setDialogOpen(false);
            } catch (err) {
                setSubmitError(
                    err instanceof Error ? err.message : "Failed to update service."
                );
            }
        },
    });

    useEffect(() => {
        setIsSlugManuallyEdited(false);
        setSubmitError(null);
        form.reset({
            id,
            name,
            slug,
            description: description ?? null,
            categoryId: categoryId ?? undefined,
        });
    }, [id, name, slug, description, categoryId, form]);

    const isSubmitting = editServiceMutation.isPending;

    return (
        <Dialog.Root
            open={dialogOpen}
            onOpenChange={(nextOpen) => {
                if (!nextOpen && !isSubmitting) {
                    setSubmitError(null);
                }
                setDialogOpen(nextOpen);
            }}
        >
            {open === undefined && !dialogOpen && (
                <Dialog.Trigger
                    render={
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="gap-1.5"
                        >
                            <Plus className="size-4" />
                            <span>Edit Service</span>
                        </Button>
                    }
                />
            )}

            <Dialog.Portal>
                <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px]" />
                <Dialog.Popup className="bg-background fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border p-0 shadow-lg outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <Card className="w-full overflow-hidden border-0 shadow-none">
                        <CardHeader className="bg-muted/30 pb-5">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="border-primary/20 bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg border">
                                        <Toolbox className="size-5" />
                                    </div>
                                    <div className="space-y-0.5">
                                        <Dialog.Title className="text-lg font-semibold tracking-tight">
                                            Edit Service
                                        </Dialog.Title>
                                        <Dialog.Description className="text-muted-foreground text-sm">
                                            Update category, name, slug, or description for this
                                            service.
                                        </Dialog.Description>
                                    </div>
                                </div>

                                <Dialog.Close
                                    aria-label="Close edit service dialog"
                                    disabled={isSubmitting}
                                    className="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex size-8 items-center justify-center rounded-md transition-colors disabled:opacity-50"
                                >
                                    <X className="size-4" />
                                </Dialog.Close>
                            </div>
                        </CardHeader>

                        <Separator />

                        <CardContent className="pt-6 text-sm">
                            <form
                                id="edit-service-form"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setSubmitError(null);
                                    void form.handleSubmit();
                                }}
                            >
                                <FieldGroup className="space-y-5">
                                    <form.Field
                                        name="categoryId"
                                        validators={{
                                            onChange: ({ value }) => {
                                                if (!value?.trim()) return undefined;
                                                return getZodFieldError(
                                                    editServiceSchema.shape.categoryId,
                                                    value.trim()
                                                );
                                            },
                                        }}
                                    >
                                        {(field) => {
                                            const isInvalid =
                                                (field.state.meta.isTouched ||
                                                    field.state.meta.isDirty) &&
                                                !field.state.meta.isValid;
                                            return (
                                                <Field data-invalid={isInvalid}>
                                                    <FieldLabel htmlFor={field.name}>Category</FieldLabel>
                                                    <CategoryCombobox
                                                        value={field.state.value ?? ""}
                                                        onChange={(nextCategoryId) => {
                                                            field.handleChange(nextCategoryId || undefined);
                                                        }}
                                                        disabled={isSubmitting}
                                                        placeholder="Select a category..."
                                                    />
                                                    <FieldDescription>
                                                        Pre-selected from the current service; change it
                                                        anytime to reassign categories.
                                                    </FieldDescription>
                                                    {isInvalid && (
                                                        <FieldError
                                                            errors={toFieldErrors(field.state.meta.errors)}
                                                        />
                                                    )}
                                                </Field>
                                            );
                                        }}
                                    </form.Field>

                                    <form.Field
                                        name="name"
                                        validators={{
                                            onChange: ({ value }) => {
                                                const trimmed = (value ?? "").trim();
                                                if (!trimmed) return "Service name is required.";
                                                return getZodFieldError(
                                                    editServiceSchema.shape.name,
                                                    trimmed
                                                );
                                            },
                                        }}
                                    >
                                        {(field) => {
                                            const isInvalid =
                                                (field.state.meta.isTouched ||
                                                    field.state.meta.isDirty) &&
                                                !field.state.meta.isValid;
                                            return (
                                                <Field data-invalid={isInvalid}>
                                                    <FieldLabel htmlFor={field.name}>
                                                        Service Name
                                                    </FieldLabel>
                                                    <Input
                                                        id={field.name}
                                                        name={field.name}
                                                        value={field.state.value ?? ""}
                                                        onBlur={field.handleBlur}
                                                        onChange={(e) => {
                                                            const nextName = e.target.value;
                                                            field.handleChange(nextName);
                                                            if (!isSlugManuallyEdited) {
                                                                form.setFieldValue(
                                                                    "slug",
                                                                    slugify(nextName, {
                                                                        lower: true,
                                                                        strict: true,
                                                                    })
                                                                );
                                                            }
                                                        }}
                                                        disabled={isSubmitting}
                                                        aria-invalid={isInvalid}
                                                        placeholder="e.g. GST Registration Filing"
                                                        autoComplete="off"
                                                        className="h-10"
                                                    />
                                                    {isInvalid && (
                                                        <FieldError
                                                            errors={toFieldErrors(field.state.meta.errors)}
                                                        />
                                                    )}
                                                </Field>
                                            );
                                        }}
                                    </form.Field>

                                    <form.Field
                                        name="slug"
                                        validators={{
                                            onChange: ({ value }) => {
                                                const normalized = slugify(value ?? "", {
                                                    lower: true,
                                                    strict: true,
                                                });
                                                if (!normalized) return "URL slug is required.";
                                                return getZodFieldError(
                                                    editServiceSchema.shape.slug,
                                                    normalized
                                                );
                                            },
                                        }}
                                    >
                                        {(field) => {
                                            const isInvalid =
                                                (field.state.meta.isTouched ||
                                                    field.state.meta.isDirty) &&
                                                !field.state.meta.isValid;
                                            return (
                                                <Field data-invalid={isInvalid}>
                                                    <div className="flex items-center justify-between">
                                                        <FieldLabel htmlFor={field.name}>URL Slug</FieldLabel>
                                                        {isSlugManuallyEdited && (
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setIsSlugManuallyEdited(false);
                                                                    form.setFieldValue(
                                                                        "slug",
                                                                        slugify(form.getFieldValue("name") ?? "", {
                                                                            lower: true,
                                                                            strict: true,
                                                                        })
                                                                    );
                                                                }}
                                                                className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs font-medium transition-colors"
                                                            >
                                                                <Sparkles className="size-3" />
                                                                <span>Auto-sync with name</span>
                                                            </button>
                                                        )}
                                                    </div>
                                                    <InputGroup className="h-10">
                                                        <InputGroupAddon align="inline-start">
                                                            <InputGroupText className="text-muted-foreground gap-1.5">
                                                                <Link2 className="size-3.5" />
                                                                <span>/services/</span>
                                                            </InputGroupText>
                                                        </InputGroupAddon>
                                                        <Input
                                                            id={field.name}
                                                            name={field.name}
                                                            value={field.state.value ?? ""}
                                                            onBlur={field.handleBlur}
                                                            onChange={(e) => {
                                                                setIsSlugManuallyEdited(true);
                                                                field.handleChange(
                                                                    slugify(e.target.value, {
                                                                        lower: true,
                                                                        strict: true,
                                                                    })
                                                                );
                                                            }}
                                                            disabled={isSubmitting}
                                                            aria-invalid={isInvalid}
                                                            placeholder="gst-registration-filing"
                                                            autoComplete="off"
                                                            className="border-0 bg-transparent font-mono text-sm shadow-none focus-visible:ring-0"
                                                        />
                                                    </InputGroup>
                                                    <FieldDescription>
                                                        Unique URL-friendly identifier used in public
                                                        service routes.
                                                    </FieldDescription>
                                                    {isInvalid && (
                                                        <FieldError
                                                            errors={toFieldErrors(field.state.meta.errors)}
                                                        />
                                                    )}
                                                </Field>
                                            );
                                        }}
                                    </form.Field>

                                    <form.Field
                                        name="description"
                                        validators={{
                                            onChange: ({ value }) => {
                                                if (!value) return undefined;
                                                return getZodFieldError(
                                                    editServiceSchema.shape.description,
                                                    value
                                                );
                                            },
                                        }}
                                    >
                                        {(field) => {
                                            const isInvalid =
                                                (field.state.meta.isTouched ||
                                                    field.state.meta.isDirty) &&
                                                !field.state.meta.isValid;
                                            const currentText = field.state.value ?? "";
                                            const charCount = currentText.length;
                                            const maxChars = 250;

                                            return (
                                                <Field data-invalid={isInvalid}>
                                                    <FieldLabel htmlFor={field.name}>
                                                        Description
                                                    </FieldLabel>
                                                    <InputGroup>
                                                        <InputGroupTextarea
                                                            id={field.name}
                                                            name={field.name}
                                                            value={currentText}
                                                            onBlur={field.handleBlur}
                                                            onChange={(e) =>
                                                                field.handleChange(e.target.value || null)
                                                            }
                                                            disabled={isSubmitting}
                                                            placeholder="Briefly describe what this service covers and deliverables..."
                                                            rows={4}
                                                            maxLength={maxChars}
                                                            className="min-h-24 resize-none"
                                                            aria-invalid={isInvalid}
                                                        />
                                                        <InputGroupAddon
                                                            align="block-end"
                                                            className="border-border/50 bg-muted/20 justify-between border-t px-3 py-1.5"
                                                        >
                              <span className="text-muted-foreground text-xs">
                                Shown on service listings and detail pages
                              </span>
                                                            <InputGroupText
                                                                className={`text-xs tabular-nums ${
                                                                    charCount >= maxChars
                                                                        ? "text-destructive font-medium"
                                                                        : "text-muted-foreground"
                                                                }`}
                                                            >
                                                                {charCount}/{maxChars}
                                                            </InputGroupText>
                                                        </InputGroupAddon>
                                                    </InputGroup>
                                                    {isInvalid && (
                                                        <FieldError
                                                            errors={toFieldErrors(field.state.meta.errors)}
                                                        />
                                                    )}
                                                </Field>
                                            );
                                        }}
                                    </form.Field>

                                    {submitError && (
                                        <p className="text-destructive text-xs font-medium">
                                            {submitError}
                                        </p>
                                    )}
                                </FieldGroup>
                            </form>
                        </CardContent>

                        <Separator />

                        <CardFooter className="bg-muted/20 flex items-center justify-end gap-2.5 py-4">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isSubmitting}
                                onClick={() => setDialogOpen(false)}
                            >
                                Cancel
                            </Button>

                            <form.Subscribe selector={(state) => [state.isSubmitting] as const}>
                                {([isFormSubmitting]) => (
                                    <Button
                                        type="button"
                                        size="sm"
                                        disabled={isSubmitting || isFormSubmitting}
                                        onClick={() => {
                                            setSubmitError(null);
                                            void form.handleSubmit();
                                        }}
                                        className="min-w-32 gap-1.5"
                                    >
                                        {isSubmitting || isFormSubmitting ? (
                                            <>
                                                <Loader2 className="size-3.5 animate-spin" />
                                                <span>Saving...</span>
                                            </>
                                        ) : (
                                            <span>Save Changes</span>
                                        )}
                                    </Button>
                                )}
                            </form.Subscribe>
                        </CardFooter>
                    </Card>
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    );
}