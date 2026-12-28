"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { useForm, useSelector } from "@tanstack/react-form";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import slugify from "slugify";
import {
    CheckIcon,
    Files,
    IndianRupee,
    Link2,
    Loader2,
    LoaderCircleIcon,
    Plus,
    RotateCcw,
    Sparkles,
    Toolbox,
    Trash2,
    X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import {
    Stepper,
    StepperIndicator,
    StepperItem,
    StepperNav,
    StepperTrigger,
} from "@/components/reui/stepper";
import {
    CategoryCombobox,
    type CategorySummary,
} from "@/components/combobox/category-combobox";
import {
    createServiceStepSchema,
    type CreateServiceStepSchema,
} from "@/lib/types/service";
import {
    allowedMimeTypeSchema,
    createDocumentRequirementSchema,
    type AllowedMimeTypeSchema,
} from "@/lib/types/document";
import { requiresPrice, serviceSubmissionSchema } from "@/lib/types/service-pricing";
import { useTRPC } from "@/trpc/client";

interface CreateServiceFormProps {
    slug?: string;
    initialCategory?: CategorySummary | null;
    onSuccess?: () => void;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
}

const allSteps = [
    {
        title: "Service Details",
        icon: <Toolbox className="size-4 shrink-0" />,
    },
    {
        title: "Documents",
        icon: <Files className="size-4 shrink-0" />,
    },
    {
        title: "Price",
        icon: <IndianRupee className="size-4 shrink-0" />,
    },
];

type SizeUnit = "MB" | "KB";

const BYTES_PER_UNIT: Record<SizeUnit, number> = {
    KB: 1024,
    MB: 1024 * 1024,
};

const DEFAULT_MAX_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_DOC_DESCRIPTION_CHARS = 250;

const SIZE_PRESETS = [
    { label: "500 KB", bytes: 500 * 1024 },
    { label: "1 MB", bytes: 1 * 1024 * 1024 },
    { label: "2 MB", bytes: 2 * 1024 * 1024 },
    { label: "5 MB", bytes: 5 * 1024 * 1024 },
    { label: "10 MB", bytes: 10 * 1024 * 1024 },
];

function bytesToUnitValue(bytes: number, unit: SizeUnit): string {
    if (!bytes) return "";
    const raw = bytes / BYTES_PER_UNIT[unit];
    return Number(raw.toFixed(2)).toString();
}

function formatMaxSize(bytes: number): string {
    if (!bytes) return "0 B";
    if (bytes >= 1024 * 1024) {
        return `${Number((bytes / (1024 * 1024)).toFixed(2))} MB`;
    }
    if (bytes >= 1024) {
        return `${Number((bytes / 1024).toFixed(2))} KB`;
    }
    return `${bytes} B`;
}

function computeFinalPrice(
    amount: number,
    commType: "FIXED" | "PERCENTAGE" | string,
    commValue: number
): number {
    const safeAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
    const safeComm = Number.isFinite(commValue) ? Math.max(0, commValue) : 0;

    if (commType === "PERCENTAGE") {
        return Number((safeAmount + (safeAmount * safeComm) / 100).toFixed(2));
    }
    return Number((safeAmount + safeComm).toFixed(2));
}

function computeGstAmount(baseAmount: number, gstRate: number): number {
    const safeAmount = Number.isFinite(baseAmount) ? Math.max(0, baseAmount) : 0;
    const safeGst = Number.isFinite(gstRate) ? Math.max(0, gstRate) : 0;
    return Number(((safeAmount * safeGst) / 100).toFixed(2));
}

function computeMerchantPayable(amount: number, gstRate: number): number {
    return Number((amount + computeGstAmount(amount, gstRate)).toFixed(2));
}

function computePayableTotal(finalPrice: number, gstRate: number): number {
    return Number((finalPrice + computeGstAmount(finalPrice, gstRate)).toFixed(2));
}

const serviceStep = createServiceStepSchema.pick({ service: true });
const documentsStep = createServiceStepSchema.pick({ documents: true });

function isStepValid(values: CreateServiceStepSchema, step: number) {
    if (step === 1) return serviceStep.safeParse(values).success;
    if (step === 2) return documentsStep.safeParse(values).success;
    return serviceSubmissionSchema.safeParse(values).success;
}

export function CreateServiceFormDialog({
    slug,
    initialCategory = null,
    onSuccess,
    open,
    onOpenChange,
}: CreateServiceFormProps) {
    const trpc = useTRPC();

    const [internalOpen, setInternalOpen] = useState(false);
    const dialogOpen = open ?? internalOpen;
    const setDialogOpen = onOpenChange ?? setInternalOpen;

    const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
    const [step, setStep] = useState<number>(1);
    const [submitError, setSubmitError] = useState<string | null>(null);

    const [docName, setDocName] = useState("");
    const [docDescription, setDocDescription] = useState("");
    const [docMimeType, setDocMimeType] =
        useState<AllowedMimeTypeSchema>("application/pdf");
    const [docMaxSizeBytes, setDocMaxSizeBytes] = useState<number>(
        DEFAULT_MAX_SIZE_BYTES
    );
    const [docSizeUnit, setDocSizeUnit] = useState<SizeUnit>("MB");
    const [docRequired, setDocRequired] = useState(true);
    const [docError, setDocError] = useState<string | null>(null);

    const normalizedSlug = slug?.trim() || undefined;
    const isCategoryLocked = Boolean(normalizedSlug || initialCategory);

    const { data: slugCategoriesData } = useInfiniteQuery({
        ...trpc.public.category.filterCategories.infiniteQueryOptions(
            {
                limit: 50,
                direction: "forward",
                search: normalizedSlug,
            },
            {
                getNextPageParam: (lastPage) => lastPage.nextCursor,
                initialCursor: undefined,
            }
        ),
        enabled: Boolean(normalizedSlug && !initialCategory),
    });

    const resolvedCategory: CategorySummary | null =
        initialCategory ??
        (normalizedSlug
            ? slugCategoriesData?.pages
                  .flatMap((page) => page.categories)
                  .find((cat) => cat.slug === normalizedSlug) ?? null
            : null);

    const resolvedCategoryId = resolvedCategory?.id ?? undefined;

    const defaultValues: CreateServiceStepSchema = {
        service: {
            type: "FLAT",
            name: "",
            slug: "",
            description: "",
            categoryId: resolvedCategoryId,
        },
        documents: [],
        price: {
            amount: 0,
            commType: "FIXED",
            commValue: 0,
            gst: 18,
            finalPrice: 0,
            isActive: true,
        },
    };

    const createServiceMutation = useMutation(
        trpc.admin.service.createService.mutationOptions()
    );

    const form = useForm({
        defaultValues,
        validators: {
            onChange: serviceSubmissionSchema,
            onSubmit: serviceSubmissionSchema,
        },
        onSubmit: async ({ value }) => {
            if (step !== (requiresPrice(value.service.type) ? allSteps.length : 2)) return;

            const targetCategoryId =
                resolvedCategoryId || value.service.categoryId?.trim() || undefined;

            const { price } = value;
            const normalizedPrice = requiresPrice(value.service.type) && price
                ? {
                    ...price,
                    finalPrice: computeFinalPrice(price.amount, price.commType, price.commValue),
                }
                : undefined;

            const candidate: CreateServiceStepSchema = {
                ...value,
                service: {
                    ...value.service,
                    categoryId: targetCategoryId,
                },
                price: normalizedPrice,
            };

            const parsed = serviceSubmissionSchema.safeParse(candidate);
            if (!parsed.success) {
                const firstIssue = parsed.error.issues[0];
                const fieldPath = firstIssue?.path?.join(".") || "form";
                setSubmitError(`${fieldPath}: ${firstIssue?.message ?? "Invalid input"}`);
                return;
            }

            setSubmitError(null);

            const payload = parsed.data;

            await toast.promise(createServiceMutation.mutateAsync(payload), {
                loading: "Creating service...",
                success: "Service created successfully!",
                error: (err) => `Error creating service: ${err.message}`,
            });

            handleReset();
            setDialogOpen(false);
            onSuccess?.();
        },
    });

    const serviceType = useSelector(form.store, (state) => state.values.service.type);
    const showPrice = requiresPrice(serviceType);
    const steps = showPrice ? allSteps : allSteps.slice(0, 2);

    useEffect(() => {
        form.setFieldValue("service.categoryId", resolvedCategoryId);
    }, [resolvedCategoryId, form]);

    const resetDocDraft = () => {
        setDocName("");
        setDocDescription("");
        setDocMimeType("application/pdf");
        setDocMaxSizeBytes(DEFAULT_MAX_SIZE_BYTES);
        setDocSizeUnit("MB");
        setDocRequired(true);
        setDocError(null);
    };

    const handleReset = () => {
        form.reset({
            ...defaultValues,
            service: {
                ...defaultValues.service,
                categoryId: resolvedCategoryId,
            },
        });
        setIsSlugManuallyEdited(false);
        setSubmitError(null);
        resetDocDraft();
        setStep(1);
    };

    const handleAddDocument = () => {
        const parsed = createDocumentRequirementSchema.safeParse({
            name: docName.trim(),
            description: docDescription.trim() ? docDescription.trim() : undefined,
            mimeType: docMimeType,
            maxSizeBytes: docMaxSizeBytes,
            required: docRequired,
        });

        if (!parsed.success) {
            setDocError(
                parsed.error.issues[0]?.message ?? "Invalid document requirement"
            );
            return;
        }

        setDocError(null);
        const currentDocs = form.getFieldValue("documents") ?? [];
        form.setFieldValue("documents", [...currentDocs, parsed.data]);

        resetDocDraft();
    };

    const handleRemoveDocument = (indexToRemove: number) => {
        const currentDocs = form.getFieldValue("documents") ?? [];
        form.setFieldValue(
            "documents",
            currentDocs.filter((_, idx) => idx !== indexToRemove)
        );
    };

    const syncComputedFinalPrice = (
        nextAmount?: number,
        nextCommType?: string,
        nextCommValue?: number
    ) => {
        const currentPrice = form.getFieldValue("price");
        if (!currentPrice) return;
        const amount = nextAmount ?? currentPrice.amount;
        const commType = nextCommType ?? currentPrice.commType;
        const commValue = nextCommValue ?? currentPrice.commValue;
        form.setFieldValue(
            "price.finalPrice",
            computeFinalPrice(amount, commType, commValue)
        );
    };

    const handleNextStep = () => {
        if (!isStepValid(form.state.values, step)) return;
        setSubmitError(null);
        setStep((prev) => Math.min(steps.length, prev + 1));
    };

    const handlePreviousStep = () => {
        setSubmitError(null);
        setStep((prev) => Math.max(1, prev - 1));
    };

    return (
        <Dialog.Root open={dialogOpen} onOpenChange={setDialogOpen}>
            {!dialogOpen && (
                <Dialog.Trigger
                    render={
                        <Button type="button" className="gap-1.5">
                            <Plus className="size-4" />
                            <span>Create Service</span>
                        </Button>
                    }
                />
            )}

            <Dialog.Portal>
                <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px]" />
                <Dialog.Popup className="bg-background scrollbar-hide fixed top-1/2 left-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border p-0 shadow-lg outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <Card className="w-full overflow-hidden border-0 shadow-none">
                        <CardHeader className="bg-muted/30 space-y-4 pb-6">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="border-primary/20 bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg border">
                                        <Toolbox className="size-5" />
                                    </div>
                                    <div className="space-y-0.5">
                                        <Dialog.Title className="text-lg font-semibold tracking-tight">
                                            Create Service
                                        </Dialog.Title>
                                        <Dialog.Description className="text-muted-foreground text-sm">
                                            {showPrice
                                                ? "Configure service details, documents, and pricing."
                                                : "Configure service details and documents. Pricing is agreed by quotation."}
                                        </Dialog.Description>
                                    </div>
                                </div>

                                <Dialog.Close
                                    aria-label="Close create service dialog"
                                    className="text-muted-foreground hover:bg-muted hover:text-foreground inline-flex size-8 items-center justify-center rounded-md transition-colors"
                                >
                                    <X className="size-4" />
                                </Dialog.Close>
                            </div>

                            <Stepper
                                value={step}
                                onValueChange={(nextStep) => {
                                    if (nextStep < 1 || nextStep > steps.length) return;
                                    for (let i = step; i < nextStep; i++) {
                                        if (!isStepValid(form.state.values, i)) return;
                                    }
                                    setSubmitError(null);
                                    setStep(nextStep);
                                }}
                                indicators={{
                                    completed: <CheckIcon className="size-3.5" />,
                                    loading: (
                                        <LoaderCircleIcon className="size-3.5 animate-spin" />
                                    ),
                                }}
                                className="mx-auto w-full max-w-xl pt-2"
                            >
                                <StepperNav className="w-full items-start justify-between gap-2">
                                    {steps.map((item, index) => (
                                        <StepperItem
                                            key={item.title}
                                            step={index + 1}
                                            className="relative flex min-w-0 flex-1 flex-col items-center justify-center"
                                        >
                                            <StepperTrigger className="flex w-full flex-col items-center justify-center gap-2 text-center">
                                                <StepperIndicator className="mx-auto">
                                                    {index + 1}
                                                </StepperIndicator>
                                                <span className="group-data-[state=inactive]/step:text-muted-foreground inline-flex items-center justify-center gap-1.5 text-center text-xs font-semibold whitespace-nowrap sm:text-sm">
                                                    {item.icon}
                                                    <span>{item.title}</span>
                                                </span>
                                            </StepperTrigger>
                                        </StepperItem>
                                    ))}
                                </StepperNav>
                            </Stepper>
                        </CardHeader>

                        <Separator />

                        <CardContent className="pt-6 text-sm">
                            <form
                                id="create-service-form"
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    if (step !== steps.length) return;
                                    setSubmitError(null);
                                    void form.handleSubmit();
                                }}
                            >
                                {step === 1 && (
                                    <div className="space-y-5">
                                        <FieldGroup className="space-y-5">
                                            <form.Field
                                                name="service.categoryId"
                                                children={(field) => {
                                                    const isInvalid =
                                                        (field.state.meta.isTouched ||
                                                            field.state.meta.isDirty) &&
                                                        !field.state.meta.isValid;
                                                    return (
                                                        <Field data-invalid={isInvalid}>
                                                            <FieldLabel htmlFor={field.name}>
                                                                Category
                                                            </FieldLabel>
                                                            <CategoryCombobox
                                                                value={field.state.value ?? ""}
                                                                onChange={(nextCategoryId) => {
                                                                    field.handleChange(
                                                                        nextCategoryId || undefined
                                                                    );
                                                                    field.handleBlur();
                                                                }}
                                                                onBlur={field.handleBlur}
                                                                disabled={isCategoryLocked}
                                                                initialCategory={resolvedCategory}
                                                                fallbackLabel={
                                                                    resolvedCategory?.name ??
                                                                    (normalizedSlug
                                                                        ? normalizedSlug.replace(/-/g, " ")
                                                                        : undefined)
                                                                }
                                                                placeholder="Select a category..."
                                                            />
                                                            <FieldDescription>
                                                                {isCategoryLocked
                                                                    ? "Category is pre-selected from the route slug."
                                                                    : "Choose the category this service belongs to."}
                                                            </FieldDescription>
                                                            {isInvalid && (
                                                                <FieldError errors={field.state.meta.errors} />
                                                            )}
                                                        </Field>
                                                    );
                                                }}
                                            />

                                            <form.Field
                                                name="service.type"
                                                children={(field) => (
                                                    <Field>
                                                        <FieldLabel htmlFor={field.name}>Pricing Type</FieldLabel>
                                                        <Select
                                                            value={field.state.value}
                                                            onValueChange={(type) => {
                                                                if (type !== "FLAT" && type !== "QUANTITY" && type !== "QUOTATION") return;
                                                                field.handleChange(type);
                                                                if (!requiresPrice(type)) {
                                                                    form.setFieldValue("price", undefined);
                                                                } else if (!form.getFieldValue("price")) {
                                                                    form.setFieldValue("price", defaultValues.price);
                                                                }
                                                                setSubmitError(null);
                                                            }}
                                                        >
                                                            <SelectTrigger id={field.name} className="h-10">
                                                                <SelectValue placeholder="Select pricing type" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectGroup>
                                                                    <SelectItem value="FLAT">Flat</SelectItem>
                                                                    <SelectItem value="QUANTITY">Quantity</SelectItem>
                                                                    <SelectItem value="QUOTATION">Quotation</SelectItem>
                                                                </SelectGroup>
                                                            </SelectContent>
                                                        </Select>
                                                    </Field>
                                                )}
                                            />

                                            <form.Field
                                                name="service.name"
                                                children={(field) => {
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
                                                                value={field.state.value}
                                                                onBlur={field.handleBlur}
                                                                onChange={(e) => {
                                                                    const nextName = e.target.value;
                                                                    field.handleChange(nextName);
                                                                    if (!isSlugManuallyEdited) {
                                                                        form.setFieldValue(
                                                                            "service.slug",
                                                                            slugify(nextName, {
                                                                                lower: true,
                                                                                strict: true,
                                                                            })
                                                                        );
                                                                    }
                                                                }}
                                                                aria-invalid={isInvalid}
                                                                placeholder="e.g. GST Registration Filing"
                                                                autoComplete="off"
                                                                className="h-10"
                                                            />
                                                            {isInvalid && (
                                                                <FieldError errors={field.state.meta.errors} />
                                                            )}
                                                        </Field>
                                                    );
                                                }}
                                            />

                                            <form.Field
                                                name="service.slug"
                                                children={(field) => {
                                                    const isInvalid =
                                                        (field.state.meta.isTouched ||
                                                            field.state.meta.isDirty) &&
                                                        !field.state.meta.isValid;
                                                    return (
                                                        <Field data-invalid={isInvalid}>
                                                            <div className="flex items-center justify-between">
                                                                <FieldLabel htmlFor={field.name}>
                                                                    URL Slug
                                                                </FieldLabel>
                                                                {isSlugManuallyEdited && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            setIsSlugManuallyEdited(false);
                                                                            form.setFieldValue(
                                                                                "service.slug",
                                                                                slugify(
                                                                                    form.getFieldValue("service.name"),
                                                                                    {
                                                                                        lower: true,
                                                                                        strict: true,
                                                                                    }
                                                                                )
                                                                            );
                                                                        }}
                                                                        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-xs font-medium transition-colors"
                                                                    >
                                                                        <Sparkles className="size-3" />
                                                                        Auto-sync with name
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
                                                                    value={field.state.value}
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
                                                                <FieldError errors={field.state.meta.errors} />
                                                            )}
                                                        </Field>
                                                    );
                                                }}
                                            />

                                            <form.Field
                                                name="service.description"
                                                children={(field) => {
                                                    const isInvalid =
                                                        (field.state.meta.isTouched ||
                                                            field.state.meta.isDirty) &&
                                                        !field.state.meta.isValid;
                                                    const charCount = (field.state.value ?? "").length;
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
                                                                    value={field.state.value ?? ""}
                                                                    onBlur={field.handleBlur}
                                                                    onChange={(e) =>
                                                                        field.handleChange(e.target.value)
                                                                    }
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
                                                                <FieldError errors={field.state.meta.errors} />
                                                            )}
                                                        </Field>
                                                    );
                                                }}
                                            />
                                        </FieldGroup>
                                    </div>
                                )}

                                {step === 2 && (
                                    <div className="space-y-5">
                                        <div className="border-border/60 bg-muted/20 rounded-lg border p-4">
                                            <FieldGroup className="space-y-4">
                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <Field data-invalid={Boolean(docError)}>
                                                        <FieldLabel htmlFor="doc-name">
                                                            Document Name
                                                        </FieldLabel>
                                                        <Input
                                                            id="doc-name"
                                                            value={docName}
                                                            onChange={(e) => {
                                                                setDocName(e.target.value);
                                                                if (docError) setDocError(null);
                                                            }}
                                                            placeholder="e.g. PAN Card"
                                                            className="bg-background h-10"
                                                        />
                                                    </Field>

                                                    <Field>
                                                        <FieldLabel htmlFor="doc-mime-type">
                                                            Allowed File Type
                                                        </FieldLabel>
                                                        <Select
                                                            value={docMimeType}
                                                            onValueChange={(val) =>
                                                                setDocMimeType(allowedMimeTypeSchema.parse(val))
                                                            }
                                                        >
                                                            <SelectTrigger
                                                                id="doc-mime-type"
                                                                className="bg-background h-10"
                                                            >
                                                                <SelectValue placeholder="Select file format" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectGroup>
                                                                    {allowedMimeTypeSchema.options.map(
                                                                        (mime) => (
                                                                            <SelectItem key={mime} value={mime}>
                                                                                {mime}
                                                                            </SelectItem>
                                                                        )
                                                                    )}
                                                                </SelectGroup>
                                                            </SelectContent>
                                                        </Select>
                                                    </Field>
                                                </div>

                                                {/* Max File Size + Quick Select Presets */}
                                                <Field data-invalid={Boolean(docError)}>
                                                    <div className="flex items-center justify-between gap-2">
                                                        <FieldLabel htmlFor="doc-max-size">
                                                            Max File Size
                                                        </FieldLabel>
                                                        <span className="text-muted-foreground text-xs tabular-nums">
                                                            {formatMaxSize(docMaxSizeBytes)} (
                                                            {docMaxSizeBytes.toLocaleString()} bytes)
                                                        </span>
                                                    </div>

                                                    <div className="border-input bg-background focus-within:ring-ring flex h-10 items-stretch overflow-hidden rounded-md border focus-within:ring-1">
                                                        <Input
                                                            id="doc-max-size"
                                                            type="number"
                                                            min={0.1}
                                                            step="any"
                                                            placeholder={docSizeUnit === "MB" ? "5" : "500"}
                                                            value={bytesToUnitValue(docMaxSizeBytes, docSizeUnit)}
                                                            onChange={(e) => {
                                                                if (docError) setDocError(null);
                                                                const parsed = parseFloat(e.target.value);
                                                                if (Number.isNaN(parsed) || parsed < 0) {
                                                                    setDocMaxSizeBytes(0);
                                                                    return;
                                                                }
                                                                setDocMaxSizeBytes(
                                                                    Math.round(parsed * BYTES_PER_UNIT[docSizeUnit])
                                                                );
                                                            }}
                                                            className="h-full flex-1 border-0 bg-transparent tabular-nums shadow-none focus-visible:ring-0"
                                                        />

                                                        <Select
                                                            value={docSizeUnit}
                                                            onValueChange={(value) => {
                                                                if (value === "MB" || value === "KB") {
                                                                    setDocSizeUnit(value);
                                                                }
                                                            }}
                                                        >
                                                            <SelectTrigger className="border-input bg-muted/40 h-full w-20 shrink-0 rounded-none border-0 border-l px-3 shadow-none focus:ring-0">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectGroup>
                                                                    <SelectItem value="MB">MB</SelectItem>
                                                                    <SelectItem value="KB">KB</SelectItem>
                                                                </SelectGroup>
                                                            </SelectContent>
                                                        </Select>
                                                    </div>

                                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                                        {SIZE_PRESETS.map((preset) => {
                                                            const isSelected = docMaxSizeBytes === preset.bytes;
                                                            return (
                                                                <Button
                                                                    key={preset.label}
                                                                    type="button"
                                                                    size="sm"
                                                                    variant={isSelected ? "default" : "outline"}
                                                                    onClick={() => {
                                                                        if (docError) setDocError(null);
                                                                        setDocSizeUnit(
                                                                            preset.bytes >= 1024 * 1024 ? "MB" : "KB"
                                                                        );
                                                                        setDocMaxSizeBytes(preset.bytes);
                                                                    }}
                                                                    className="h-7 px-2.5 text-xs"
                                                                >
                                                                    {preset.label}
                                                                </Button>
                                                            );
                                                        })}
                                                    </div>
                                                </Field>

                                                <Field>
                                                    <div className="flex items-center justify-between gap-2">
                                                        <FieldLabel htmlFor="doc-description">
                                                            Description (Optional)
                                                        </FieldLabel>
                                                        <span
                                                            className={`text-xs tabular-nums ${
                                                                docDescription.length >=
                                                                MAX_DOC_DESCRIPTION_CHARS
                                                                    ? "text-destructive font-medium"
                                                                    : "text-muted-foreground"
                                                            }`}
                                                        >
                                                            {docDescription.length}/
                                                            {MAX_DOC_DESCRIPTION_CHARS}
                                                        </span>
                                                    </div>
                                                    <Textarea
                                                        id="doc-description"
                                                        value={docDescription}
                                                        onChange={(e) =>
                                                            setDocDescription(e.target.value)
                                                        }
                                                        placeholder="e.g. Clear scan of front side showing PAN number"
                                                        rows={3}
                                                        maxLength={MAX_DOC_DESCRIPTION_CHARS}
                                                        className="bg-background min-h-20 resize-none"
                                                    />
                                                </Field>

                                                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                                    <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
                                                        <Checkbox
                                                            checked={docRequired}
                                                            onCheckedChange={(checked) =>
                                                                setDocRequired(Boolean(checked))
                                                            }
                                                        />
                                                        <span>Required document</span>
                                                    </label>

                                                    <Button
                                                        type="button"
                                                        variant="secondary"
                                                        size="sm"
                                                        onClick={handleAddDocument}
                                                        className="gap-1.5"
                                                    >
                                                        <Plus className="size-4" />
                                                        Add Requirement
                                                    </Button>
                                                </div>

                                                {docError && (
                                                    <p className="text-destructive text-xs font-medium">
                                                        {docError}
                                                    </p>
                                                )}
                                            </FieldGroup>
                                        </div>

                                        <form.Field
                                            name="documents"
                                            children={(field) => {
                                                const docs = field.state.value ?? [];
                                                const isInvalid =
                                                    (field.state.meta.isTouched ||
                                                        field.state.meta.isDirty) &&
                                                    !field.state.meta.isValid;

                                                return (
                                                    <Field data-invalid={isInvalid}>
                                                        <div className="flex items-center justify-between">
                                                            <FieldLabel>
                                                                Added Documents ({docs.length})
                                                            </FieldLabel>
                                                            <span className="text-muted-foreground text-xs">
                                                                Optional — leave empty if no uploads needed
                                                            </span>
                                                        </div>

                                                        {docs.length === 0 ? (
                                                            <div className="border-border/70 text-muted-foreground rounded-lg border border-dashed p-6 text-center text-xs">
                                                                No document requirements added yet.
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-2.5">
                                                                {docs.map((doc, idx) => (
                                                                    <div
                                                                        key={`${doc.name}-${idx}`}
                                                                        className="border-border/60 bg-card flex items-start justify-between gap-3 rounded-lg border p-3"
                                                                    >
                                                                        <div className="space-y-1">
                                                                            <div className="flex flex-wrap items-center gap-2">
                                                                                <span className="text-foreground font-medium">
                                                                                    {doc.name}
                                                                                </span>
                                                                                <span className="bg-muted text-muted-foreground rounded px-2 py-0.5 font-mono text-xs">
                                                                                    {doc.mimeType}
                                                                                </span>
                                                                                <span className="bg-muted text-muted-foreground rounded px-2 py-0.5 text-xs tabular-nums">
                                                                                    Max {formatMaxSize(doc.maxSizeBytes)}
                                                                                </span>
                                                                                <span
                                                                                    className={`rounded px-2 py-0.5 text-xs font-medium ${
                                                                                        doc.required
                                                                                            ? "bg-primary/10 text-primary"
                                                                                            : "bg-muted text-muted-foreground"
                                                                                    }`}
                                                                                >
                                                                                    {doc.required ? "Required" : "Optional"}
                                                                                </span>
                                                                            </div>
                                                                            {doc.description && (
                                                                                <p className="text-muted-foreground text-xs">
                                                                                    {doc.description}
                                                                                </p>
                                                                            )}
                                                                        </div>

                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            onClick={() => handleRemoveDocument(idx)}
                                                                            aria-label={`Remove ${doc.name}`}
                                                                            className="text-muted-foreground hover:text-destructive size-8 shrink-0"
                                                                        >
                                                                            <Trash2 className="size-4" />
                                                                        </Button>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}

                                                        {isInvalid && (
                                                            <FieldError errors={field.state.meta.errors} />
                                                        )}
                                                    </Field>
                                                );
                                            }}
                                        />
                                    </div>
                                )}

                                {showPrice && step === 3 && (
                                    <div className="space-y-5">
                                        <FieldGroup className="space-y-5">
                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <form.Field
                                                    name="price.amount"
                                                    children={(field) => {
                                                        const isInvalid =
                                                            (field.state.meta.isTouched ||
                                                                field.state.meta.isDirty) &&
                                                            !field.state.meta.isValid;
                                                        return (
                                                            <Field data-invalid={isInvalid}>
                                                                <FieldLabel htmlFor={field.name}>
                                                                    {serviceType === "QUANTITY" ? "Amount per Unit" : "Base Amount"}
                                                                </FieldLabel>
                                                                <InputGroup className="h-10">
                                                                    <InputGroupAddon align="inline-start">
                                                                        <InputGroupText>
                                                                            <IndianRupee className="size-3.5" />
                                                                        </InputGroupText>
                                                                    </InputGroupAddon>
                                                                    <Input
                                                                        id={field.name}
                                                                        name={field.name}
                                                                        type="number"
                                                                        min={0}
                                                                        step="0.01"
                                                                        value={field.state.value}
                                                                        onBlur={field.handleBlur}
                                                                        onChange={(e) => {
                                                                            const nextAmount =
                                                                                Number(e.target.value) || 0;
                                                                            field.handleChange(nextAmount);
                                                                            syncComputedFinalPrice(
                                                                                nextAmount,
                                                                                undefined,
                                                                                undefined
                                                                            );
                                                                        }}
                                                                        aria-invalid={isInvalid}
                                                                        className="border-0 bg-transparent tabular-nums shadow-none focus-visible:ring-0"
                                                                    />
                                                                </InputGroup>
                                                                {isInvalid && (
                                                                    <FieldError errors={field.state.meta.errors} />
                                                                )}
                                                            </Field>
                                                        );
                                                    }}
                                                />

                                                <form.Field
                                                    name="price.commType"
                                                    children={(field) => {
                                                        const isInvalid =
                                                            (field.state.meta.isTouched ||
                                                                field.state.meta.isDirty) &&
                                                            !field.state.meta.isValid;
                                                        return (
                                                            <Field data-invalid={isInvalid}>
                                                                <FieldLabel htmlFor={field.name}>
                                                                    Commission Type
                                                                </FieldLabel>
                                                                <Select
                                                                    value={field.state.value}
                                                                    onValueChange={(val) => {
                                                                        if (
                                                                            val === "FIXED" ||
                                                                            val === "PERCENTAGE"
                                                                        ) {
                                                                            field.handleChange(val);
                                                                            syncComputedFinalPrice(
                                                                                undefined,
                                                                                val,
                                                                                undefined
                                                                            );
                                                                        }
                                                                    }}
                                                                >
                                                                    <SelectTrigger
                                                                        id={field.name}
                                                                        className="h-10"
                                                                    >
                                                                        <SelectValue placeholder="Select commission type" />
                                                                    </SelectTrigger>
                                                                    <SelectContent>
                                                                        <SelectGroup>
                                                                            <SelectItem value="FIXED">
                                                                                Fixed (₹)
                                                                            </SelectItem>
                                                                            <SelectItem value="PERCENTAGE">
                                                                                Percentage (%)
                                                                            </SelectItem>
                                                                        </SelectGroup>
                                                                    </SelectContent>
                                                                </Select>
                                                                {isInvalid && (
                                                                    <FieldError errors={field.state.meta.errors} />
                                                                )}
                                                            </Field>
                                                        );
                                                    }}
                                                />
                                            </div>

                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <form.Field
                                                    name="price.commValue"
                                                    children={(field) => {
                                                        const isInvalid =
                                                            (field.state.meta.isTouched ||
                                                                field.state.meta.isDirty) &&
                                                            !field.state.meta.isValid;
                                                        return (
                                                            <Field data-invalid={isInvalid}>
                                                                <FieldLabel htmlFor={field.name}>
                                                                    Commission Value
                                                                </FieldLabel>
                                                                <Input
                                                                    id={field.name}
                                                                    name={field.name}
                                                                    type="number"
                                                                    min={0}
                                                                    step="0.01"
                                                                    value={field.state.value}
                                                                    onBlur={field.handleBlur}
                                                                    onChange={(e) => {
                                                                        const nextCommValue =
                                                                            Number(e.target.value) || 0;
                                                                        field.handleChange(nextCommValue);
                                                                        syncComputedFinalPrice(
                                                                            undefined,
                                                                            undefined,
                                                                            nextCommValue
                                                                        );
                                                                    }}
                                                                    aria-invalid={isInvalid}
                                                                    className="h-10 tabular-nums"
                                                                />
                                                                <FieldDescription>
                                                                    Added on top of base amount to calculate final
                                                                    price.
                                                                </FieldDescription>
                                                                {isInvalid && (
                                                                    <FieldError errors={field.state.meta.errors} />
                                                                )}
                                                            </Field>
                                                        );
                                                    }}
                                                />

                                                <form.Field
                                                    name="price.gst"
                                                    children={(field) => {
                                                        const isInvalid =
                                                            (field.state.meta.isTouched ||
                                                                field.state.meta.isDirty) &&
                                                            !field.state.meta.isValid;
                                                        return (
                                                            <Field data-invalid={isInvalid}>
                                                                <FieldLabel htmlFor={field.name}>
                                                                    GST (%)
                                                                </FieldLabel>
                                                                <Input
                                                                    id={field.name}
                                                                    name={field.name}
                                                                    type="number"
                                                                    min={0}
                                                                    max={100}
                                                                    step="0.01"
                                                                    value={field.state.value}
                                                                    onBlur={field.handleBlur}
                                                                    onChange={(e) =>
                                                                        field.handleChange(Number(e.target.value) || 0)
                                                                    }
                                                                    aria-invalid={isInvalid}
                                                                    className="h-10 tabular-nums"
                                                                />
                                                                <FieldDescription>
                                                                    Applied on top of base amount for merchant
                                                                    payable and final price for customer billing.
                                                                </FieldDescription>
                                                                {isInvalid && (
                                                                    <FieldError errors={field.state.meta.errors} />
                                                                )}
                                                            </Field>
                                                        );
                                                    }}
                                                />
                                            </div>

                                            <form.Subscribe
                                                selector={(state) =>
                                                    [
                                                        state.values.price?.amount ?? 0,
                                                        state.values.price?.commType ?? "FIXED",
                                                        state.values.price?.commValue ?? 0,
                                                        state.values.price?.gst ?? 0,
                                                    ] as const
                                                }
                                                children={([amount, commType, commValue, gst]) => {
                                                    const baseGstAmount = computeGstAmount(amount, gst);
                                                    const merchantPayable = computeMerchantPayable(
                                                        amount,
                                                        gst
                                                    );
                                                    const finalPrice = computeFinalPrice(
                                                        amount,
                                                        commType,
                                                        commValue
                                                    );
                                                    const customerGstAmount = computeGstAmount(
                                                        finalPrice,
                                                        gst
                                                    );
                                                    const totalPayable = computePayableTotal(
                                                        finalPrice,
                                                        gst
                                                    );

                                                    return (
                                                        <div className="space-y-4">
                                                            <Field>
                                                                <FieldLabel htmlFor="price-final">
                                                                    Final Price (Before GST)
                                                                </FieldLabel>
                                                                <InputGroup className="bg-muted/30 h-10">
                                                                    <InputGroupAddon align="inline-start">
                                                                        <InputGroupText>
                                                                            <IndianRupee className="size-3.5" />
                                                                        </InputGroupText>
                                                                    </InputGroupAddon>
                                                                    <Input
                                                                        id="price-final"
                                                                        type="number"
                                                                        readOnly
                                                                        value={finalPrice}
                                                                        className="border-0 bg-transparent font-semibold tabular-nums shadow-none focus-visible:ring-0"
                                                                    />
                                                                </InputGroup>
                                                                <FieldDescription>
                                                                    Automatically calculated from base amount and
                                                                    commission.
                                                                </FieldDescription>
                                                            </Field>

                                                            <div className="border-border/60 bg-muted/20 space-y-1.5 rounded-lg border p-3 text-xs">
                                                                <div className="flex items-center justify-between">
                                                                    <span className="text-muted-foreground">
                                                                        {serviceType === "QUANTITY" ? "Amount per Unit" : "Base Amount"}
                                                                    </span>
                                                                    <span className="font-medium tabular-nums">
                                                                        ₹{amount.toFixed(2)}
                                                                    </span>
                                                                </div>
                                                                <div className="flex items-center justify-between">
                                                                    <span className="text-muted-foreground">
                                                                        Base GST ({gst}%)
                                                                    </span>
                                                                    <span className="font-medium tabular-nums">
                                                                        ₹{baseGstAmount.toFixed(2)}
                                                                    </span>
                                                                </div>
                                                                <div className="flex items-center justify-between font-medium">
                                                                    <span className="text-muted-foreground">
                                                                        Merchant Payable (Base + GST)
                                                                    </span>
                                                                    <span className="tabular-nums">
                                                                        ₹{merchantPayable.toFixed(2)}
                                                                    </span>
                                                                </div>
                                                                <Separator className="my-1.5" />
                                                                <div className="flex items-center justify-between">
                                                                    <span className="text-muted-foreground">
                                                                        Final Price (Before GST)
                                                                    </span>
                                                                    <span className="font-medium tabular-nums">
                                                                        ₹{finalPrice.toFixed(2)}
                                                                    </span>
                                                                </div>
                                                                <div className="flex items-center justify-between">
                                                                    <span className="text-muted-foreground">
                                                                        Customer GST ({gst}%)
                                                                    </span>
                                                                    <span className="font-medium tabular-nums">
                                                                        ₹{customerGstAmount.toFixed(2)}
                                                                    </span>
                                                                </div>
                                                                <Separator className="my-1.5" />
                                                                <div className="flex items-center justify-between text-sm font-semibold">
                                                                    <span>Customer Payable</span>
                                                                    <span className="tabular-nums">
                                                                        ₹{totalPayable.toFixed(2)}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                }}
                                            />

                                        </FieldGroup>
                                    </div>
                                )}
                                {submitError && (
                                    <p role="alert" className="mt-3 text-destructive text-xs font-medium">
                                        {submitError}
                                    </p>
                                )}
                            </form>
                        </CardContent>

                        <Separator />

                        <CardFooter className="bg-muted/20 flex items-center justify-between gap-2.5 py-4">
                            <div className="flex items-center gap-2">
                                <form.Subscribe
                                    selector={(state) => [state.isSubmitting, state.isDirty]}
                                    children={([isSubmitting, isDirty]) => (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            onClick={handleReset}
                                            disabled={!isDirty || isSubmitting}
                                            className="gap-1.5"
                                        >
                                            <RotateCcw className="size-4" />
                                            Reset
                                        </Button>
                                    )}
                                />
                            </div>

                            <div className="flex items-center gap-2.5">
                                {step > 1 && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handlePreviousStep}
                                    >
                                        Previous
                                    </Button>
                                )}

                                {step < steps.length ? (
                                    <form.Subscribe
                                        selector={(state) =>
                                            [
                                                isStepValid(state.values, step),
                                                state.isSubmitting,
                                            ] as const
                                        }
                                        children={([currentStepValid, isSubmitting]) => (
                                            <Button
                                                type="button"
                                                onClick={handleNextStep}
                                                disabled={!currentStepValid || isSubmitting}
                                            >
                                                Next Step
                                            </Button>
                                        )}
                                    />
                                ) : (
                                    <form.Subscribe
                                        selector={(state) => [
                                            state.isSubmitting,
                                            serviceSubmissionSchema.safeParse(state.values).success,
                                        ] as const}
                                        children={([isSubmitting, isValid]) => (
                                            <Button
                                                type="button"
                                                disabled={
                                                    !isValid || isSubmitting || createServiceMutation.isPending
                                                }
                                                onClick={() => {
                                                    setSubmitError(null);
                                                    void form.handleSubmit();
                                                }}
                                                className="min-w-36 gap-2"
                                            >
                                                {isSubmitting || createServiceMutation.isPending ? (
                                                    <>
                                                        <Loader2 className="size-4 animate-spin" />
                                                        Creating...
                                                    </>
                                                ) : (
                                                    <>
                                                        <Toolbox className="size-4" />
                                                        Create Service
                                                    </>
                                                )}
                                            </Button>
                                        )}
                                    />
                                )}
                            </div>
                        </CardFooter>
                    </Card>
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    );
}