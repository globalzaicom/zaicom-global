"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  CheckIcon,
  FileCheck2,
  Files,
  IndianRupee,
  Loader2,
  LoaderCircleIcon,
  RotateCcw,
  ShoppingCartPlus,
  Trash2,
  User,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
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
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/toast";
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperTrigger,
} from "@/components/reui/stepper";
import { FileUpload } from "@/components/file-upload";
import {
  createDocumentSchema,
  type CreateDocumentSchema,
} from "@/lib/types/document";
import {
  createOrderStepMerchantSchema,
  type CreateOrderStepMerchantSchema,
} from "@/lib/types/order";
import { useTRPC } from "@/trpc/client";
import { RazorpayResponse } from "@/components/providers/razorpay-provider";
import { UserCombobox } from "@/components/combobox/user-combobox";
import { useRouter } from "next/navigation";

interface MerchantOrderFormProps {
  serviceId: string;
}

interface RequiredDocumentItem {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  name: string;
  description: string | null;
  serviceId: string;
  mimeType: string;
  isRequired: boolean;
}

interface FileUploadItemData {
  key?: string;
  url?: string;
  name?: string;
  size?: number;
  type?: string;
}

interface FileUploadItemResult {
  key?: string;
  url?: string;
  etag?: string;
  data?: FileUploadItemData;
}

interface FileUploadSuccessItem {
  id?: string;
  name?: string;
  size?: number;
  type?: string;
  status?: string;
  key?: string;
  url?: string;
  file?: File;
  data?: FileUploadItemData;
  result?: FileUploadItemResult;
}

function formatINR(val: unknown): string {
  const num = Number(val);
  if (Number.isNaN(num)) return String(val ?? "0.00");
  return num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Normalizes `@/components/file-upload` `onSuccess` item into `createDocumentSchema`.
 * Handles wrapped (`item.result.data`), semi-wrapped (`item.data` / `item.result`),
 * and flat (`item.key`) response shapes.
 */
function normalizeUploadedDocument(
  reqDoc: RequiredDocumentItem,
  rawFile: unknown
): CreateDocumentSchema | null {
  if (!rawFile || typeof rawFile !== "object") {
    return null;
  }

  const record = rawFile as Partial<FileUploadSuccessItem>;

  if (record.status && record.status !== "success") {
    return null;
  }

  const result = record.result;
  const resultData = result?.data ?? record.data;
  const nestedFile = record.file;

  const key = resultData?.key ?? result?.key ?? record.key;
  if (!key) {
    return null;
  }

  const fileName = String(
    resultData?.name ??
      record.name ??
      nestedFile?.name ??
      reqDoc.name.toLowerCase().replace(/\s+/g, "-")
  );

  const mimeType = String(
    resultData?.type ??
      record.type ??
      nestedFile?.type ??
      reqDoc.mimeType ??
      "application/octet-stream"
  );

  const sizeBytes = Number(
    resultData?.size ?? record.size ?? nestedFile?.size ?? 0
  );

  const rawUrl = resultData?.url ?? result?.url ?? record.url;
  const url =
    typeof rawUrl === "string" && rawUrl.length > 0 ? rawUrl : undefined;

  const parsed = createDocumentSchema.safeParse({
    name: reqDoc.name,
    key,
    fileName,
    mimeType,
    sizeBytes: Number.isFinite(sizeBytes) && sizeBytes >= 0 ? sizeBytes : 0,
    url,
  });

  if (!parsed.success) {
    console.error("Document schema validation failed:", parsed.error.issues);
    return null;
  }

  return parsed.data;
}

function hasAllRequiredDocuments(
  uploadedDocs: CreateDocumentSchema[] | undefined,
  requiredDocs: RequiredDocumentItem[]
): boolean {
  if (requiredDocs.length === 0) return true;
  const uploaded = uploadedDocs ?? [];
  return requiredDocs
    .filter((d) => d.isRequired)
    .every((reqDoc) => uploaded.some((u) => u.name === reqDoc.name));
}

const steps = [
  {
    title: "Select User",
    icon: <User className="size-4" />,
  },
  {
    title: "Checkout Details",
    icon: <ShoppingCartPlus className="size-4" />,
  },
  {
    title: "Documents",
    icon: <Files className="size-4" />,
  },
];

function getStepSchema(stepNumber: number) {
  switch (stepNumber) {
    case 1:
      return createOrderStepMerchantSchema.pick({ userId: true });
    case 2:
      return createOrderStepMerchantSchema.pick({ checkout: true });
    case 3:
      return createOrderStepMerchantSchema.pick({ documents: true });
    default:
      return createOrderStepMerchantSchema;
  }
}

export function MerchantOrderForm({ serviceId }: MerchantOrderFormProps) {
  const router = useRouter();
  const trpc = useTRPC();
  const [step, setStep] = useState<number>(1);
  const [canSubmitForm, setCanSubmitForm] = useState(false);

  const {
    data: requiredDocuments,
    isLoading: isLoadingDocs,
  } = useQuery(
    trpc.public.document.getRequiredDocuments.queryOptions(serviceId)
  );

  const {
    data: currentPrice,
    isLoading: isLoadingPrice,
  } = useQuery(
    trpc.public.price.getCurrentPrice.queryOptions(serviceId)
  );

  const createOrderMutation = useMutation(
    trpc.merchant.order.createOrder.mutationOptions()
  );

  const verifyPaymentMutation = useMutation(
    trpc.protected.order.verifyPayment.mutationOptions()
  );

  const docList = (requiredDocuments ?? []) as RequiredDocumentItem[];

  const defaultValues: CreateOrderStepMerchantSchema = {
    userId: "",
    serviceId,
    checkout: {
      fullName: "",
      email: "",
      phone: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "",
      pincode: "",
      country: "India",
      companyName: "",
      gstin: "",
      notes: "",
    },
    documents: [],
  };

  const form = useForm({
    defaultValues,
    validators: {
      onChange: ({ value }) => {
        const result = createOrderStepMerchantSchema.safeParse(value);
        return result.success
          ? undefined
          : result.error.issues.map((issue) => issue.message).join("; ");
      },
      onSubmit: ({ value }) => {
        const result = createOrderStepMerchantSchema.safeParse(value);
        return result.success
          ? undefined
          : result.error.issues.map((issue) => issue.message).join("; ");
      },
    },
    onSubmit: async ({ value }) => {
      if (!canSubmitForm || step !== steps.length) {
        return;
      }

      if (
        !createOrderStepMerchantSchema.safeParse(value).success ||
        !hasAllRequiredDocuments(value.documents, docList)
      ) {
        return;
      }

      setCanSubmitForm(false);

      const payload: CreateOrderStepMerchantSchema = {
        ...value,
        serviceId,
      };

      try {
        const order = await createOrderMutation.mutateAsync(payload);
        toast.add({
          type: "success",
          description: "Order created successfully!",
        });
        const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
        if (!key) {
          toast.add({
            type: "error",
            description: "Razorpay not configured",
          });
          return;
        }
        if (!window.Razorpay) {
          toast.add({
            type: "error",
            description: "Razorpay not configured",
          });
          return;
        }
        const paymentObj = new window.Razorpay({
          key: key,
          order_id: order.payment.id,
          ...order.payment,
          handler: async (response: RazorpayResponse) => {
            await verifyPaymentMutation.mutateAsync({
              paymentId: response.razorpay_payment_id,
              txnId: response.razorpay_order_id,
              signature: response.razorpay_signature,
            });
            toast.add({
              type: "success",
              description: "Payment successful!",
            });
            form.reset();
            form.setFieldValue("serviceId", serviceId);
            router.push(`/orders/${order.order.orderNumber}`);
          },
        });
        paymentObj.open();

        setStep(1);
      } catch (err) {
        toast.add({
          type: "error",
          description:
            err instanceof Error
              ? `Failed to create order: ${err.message}`
              : "Failed to create order",
        });
      }
    },
  });

  // Keep `serviceId` synchronized if the prop changes
  useEffect(() => {
    form.setFieldValue("serviceId", serviceId);
  }, [form, serviceId]);

  const isStepValid = (
    values: CreateOrderStepMerchantSchema,
    stepNumber: number
  ) => {
    if (stepNumber === 1) {
      return (
        values.userId.trim().length > 0 &&
        getStepSchema(1).safeParse(values).success
      );
    }
    if (stepNumber === 2) {
      return getStepSchema(2).safeParse(values).success;
    }
    if (stepNumber === 3) {
      const schemaOk = getStepSchema(3).safeParse(values).success;
      return schemaOk && hasAllRequiredDocuments(values.documents, docList);
    }
    return createOrderStepMerchantSchema.safeParse(values).success;
  };

  const handleNextStep = () => {
    const currentValues = form.state.values;
    if (!isStepValid(currentValues, step)) {
      return;
    }
    setCanSubmitForm(false);
    setStep((prev) => Math.min(steps.length, prev + 1));
  };

  const handlePreviousStep = () => {
    setCanSubmitForm(false);
    setStep((prev) => Math.max(1, prev - 1));
  };

  const handleReset = () => {
    form.reset();
    form.setFieldValue("serviceId", serviceId);
    setCanSubmitForm(false);
    setStep(1);
  };

  const handleDocumentUploaded = (
    reqDoc: RequiredDocumentItem,
    uploadedPayload: unknown
  ) => {
    const items = Array.isArray(uploadedPayload)
      ? uploadedPayload
      : [uploadedPayload];

    const latestSuccess =
      [...items]
        .reverse()
        .find(
          (item) =>
            item &&
            typeof item === "object" &&
            (item as Partial<FileUploadSuccessItem>).status === "success"
        ) ?? items[items.length - 1];

    const normalized = normalizeUploadedDocument(reqDoc, latestSuccess);
    if (!normalized) {
      toast.add({
        type: "error",
        description: `Could not process uploaded file for ${reqDoc.name}`,
      });
      return;
    }

    const currentDocs = form.getFieldValue("documents") ?? [];
    const filtered = currentDocs.filter((d) => d.name !== reqDoc.name);
    form.setFieldValue("documents", [...filtered, normalized]);
  };

  const handleRemoveDocument = (docName: string) => {
    const currentDocs = form.getFieldValue("documents") ?? [];
    form.setFieldValue(
      "documents",
      currentDocs.filter((d) => d.name !== docName)
    );
  };

  const priceBreakdown = useMemo(() => {
    if (!currentPrice) return null;

    const baseAmount = Number(currentPrice.amount);
    const rawCommValue = Number(currentPrice.commValue);
    const finalAmount = Number(currentPrice.finalPrice);

    const isPercentage =
      String(currentPrice.commType).toUpperCase() === "PERCENTAGE";

    const commissionRupees = isPercentage
      ? (baseAmount * rawCommValue) / 100
      : rawCommValue;

    const commissionLabel = isPercentage
      ? `Commission (${rawCommValue}%)`
      : `Commission (₹${formatINR(rawCommValue)} Fixed)`;

    return {
      merchantPayable: formatINR(baseAmount),
      commissionAmount: formatINR(commissionRupees),
      commissionLabel,
      customerPayable: formatINR(finalAmount),
    };
  }, [currentPrice]);

  return (
    <Card className="w-full max-w-2xl overflow-hidden border-border/60 shadow-sm">
      <CardHeader className="space-y-4 bg-muted/30 pb-6">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
            <ShoppingCartPlus className="size-5" />
          </div>
          <div className="space-y-0.5">
            <CardTitle className="text-lg font-semibold tracking-tight">
              Create Merchant Order
            </CardTitle>
            <CardDescription className="text-sm">
              Select a customer, enter billing details, and upload required
              documents.
            </CardDescription>
          </div>
        </div>

        <Stepper
          value={step}
          onValueChange={(nextStep) => {
            if (nextStep <= step || isStepValid(form.state.values, step)) {
              setCanSubmitForm(false);
              setStep(nextStep);
            }
          }}
          indicators={{
            completed: <CheckIcon className="size-3.5" />,
            loading: <LoaderCircleIcon className="size-3.5 animate-spin" />,
          }}
          className="mx-auto w-full max-w-xl pt-2"
        >
          <StepperNav className="w-full items-center justify-between gap-2">
            {steps.map((item, index) => (
              <StepperItem
                key={item.title}
                step={index + 1}
                className="relative flex flex-1 flex-col items-center justify-center"
              >
                <StepperTrigger className="flex w-full flex-col items-center justify-center gap-2 text-center">
                  <StepperIndicator className="mx-auto">
                    {index + 1}
                  </StepperIndicator>
                  <span className="inline-flex items-center justify-center gap-1.5 text-center text-xs font-semibold group-data-[state=inactive]/step:text-muted-foreground sm:text-sm">
                    {item.icon}
                    {item.title}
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
          id="merchant-order-form"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!canSubmitForm || step !== steps.length) {
              return;
            }
            if (
              createOrderStepMerchantSchema.safeParse(form.state.values).success &&
              hasAllRequiredDocuments(form.state.values.documents, docList)
            ) {
              void form.handleSubmit();
            }
          }}
        >
          {/* Step 1: Select User */}
          {step === 1 && (
            <div className="space-y-5">
              <FieldGroup className="space-y-5">
                <form.Field
                  name="userId"
                  children={(field) => {
                    const isInvalid =
                      (field.state.meta.isTouched || field.state.meta.isDirty) &&
                      (!field.state.meta.isValid ||
                        field.state.value.trim().length === 0);

                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>
                          Select Customer
                        </FieldLabel>
                        <UserCombobox
                          value={field.state.value}
                          onChange={(selectedUserId) => {
                            field.handleChange(selectedUserId);
                            field.handleBlur();
                          }}
                          role="user"
                          placeholder="Search and select a user..."
                          className="w-full"
                        />
                        <FieldDescription>
                          Choose the customer account this order will be placed
                          for.
                        </FieldDescription>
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

          {/* Step 2: Checkout Details */}
          {step === 2 && (
            <div className="space-y-5">
              <FieldGroup className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <form.Field
                    name="checkout.fullName"
                    children={(field) => {
                      const isInvalid =
                        (field.state.meta.isTouched ||
                          field.state.meta.isDirty) &&
                        !field.state.meta.isValid;
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor={field.name}>Full Name</FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(e) => field.handleChange(e.target.value)}
                            placeholder="e.g. Aarav Sharma"
                            autoComplete="name"
                            aria-invalid={isInvalid}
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
                    name="checkout.email"
                    children={(field) => {
                      const isInvalid =
                        (field.state.meta.isTouched ||
                          field.state.meta.isDirty) &&
                        !field.state.meta.isValid;
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            type="email"
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(e) => field.handleChange(e.target.value)}
                            placeholder="name@example.com"
                            autoComplete="email"
                            aria-invalid={isInvalid}
                            className="h-10"
                          />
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
                    name="checkout.phone"
                    children={(field) => {
                      const isInvalid =
                        (field.state.meta.isTouched ||
                          field.state.meta.isDirty) &&
                        !field.state.meta.isValid;
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor={field.name}>
                            Phone Number
                          </FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            type="tel"
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(e) => field.handleChange(e.target.value)}
                            placeholder="9876543210"
                            autoComplete="tel"
                            aria-invalid={isInvalid}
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
                    name="checkout.country"
                    children={(field) => {
                      const isInvalid =
                        (field.state.meta.isTouched ||
                          field.state.meta.isDirty) &&
                        !field.state.meta.isValid;
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor={field.name}>Country</FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(e) => field.handleChange(e.target.value)}
                            placeholder="India"
                            autoComplete="country-name"
                            aria-invalid={isInvalid}
                            className="h-10"
                          />
                          {isInvalid && (
                            <FieldError errors={field.state.meta.errors} />
                          )}
                        </Field>
                      );
                    }}
                  />
                </div>

                <form.Field
                  name="checkout.addressLine1"
                  children={(field) => {
                    const isInvalid =
                      (field.state.meta.isTouched || field.state.meta.isDirty) &&
                      !field.state.meta.isValid;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>
                          Address Line 1
                        </FieldLabel>
                        <Input
                          id={field.name}
                          name={field.name}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          placeholder="House / Flat No., Street, Locality"
                          autoComplete="address-line1"
                          aria-invalid={isInvalid}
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
                  name="checkout.addressLine2"
                  children={(field) => {
                    const isInvalid =
                      (field.state.meta.isTouched || field.state.meta.isDirty) &&
                      !field.state.meta.isValid;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>
                          Address Line 2 (Optional)
                        </FieldLabel>
                        <Input
                          id={field.name}
                          name={field.name}
                          value={field.state.value ?? ""}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          placeholder="Landmark, Area, Apartment"
                          autoComplete="address-line2"
                          aria-invalid={isInvalid}
                          className="h-10"
                        />
                        {isInvalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    );
                  }}
                />

                <div className="grid gap-4 sm:grid-cols-3">
                  <form.Field
                    name="checkout.city"
                    children={(field) => {
                      const isInvalid =
                        (field.state.meta.isTouched ||
                          field.state.meta.isDirty) &&
                        !field.state.meta.isValid;
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor={field.name}>City</FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(e) => field.handleChange(e.target.value)}
                            placeholder="City"
                            autoComplete="address-level2"
                            aria-invalid={isInvalid}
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
                    name="checkout.state"
                    children={(field) => {
                      const isInvalid =
                        (field.state.meta.isTouched ||
                          field.state.meta.isDirty) &&
                        !field.state.meta.isValid;
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor={field.name}>State</FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(e) => field.handleChange(e.target.value)}
                            placeholder="State"
                            autoComplete="address-level1"
                            aria-invalid={isInvalid}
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
                    name="checkout.pincode"
                    children={(field) => {
                      const isInvalid =
                        (field.state.meta.isTouched ||
                          field.state.meta.isDirty) &&
                        !field.state.meta.isValid;
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor={field.name}>Pincode</FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(e) => field.handleChange(e.target.value)}
                            placeholder="800001"
                            autoComplete="postal-code"
                            aria-invalid={isInvalid}
                            className="h-10 tabular-nums"
                          />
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
                    name="checkout.companyName"
                    children={(field) => {
                      const isInvalid =
                        (field.state.meta.isTouched ||
                          field.state.meta.isDirty) &&
                        !field.state.meta.isValid;
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor={field.name}>
                            Company Name (Optional)
                          </FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            value={field.state.value ?? ""}
                            onBlur={field.handleBlur}
                            onChange={(e) => field.handleChange(e.target.value)}
                            placeholder="Business / Organization"
                            autoComplete="organization"
                            aria-invalid={isInvalid}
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
                    name="checkout.gstin"
                    children={(field) => {
                      const isInvalid =
                        (field.state.meta.isTouched ||
                          field.state.meta.isDirty) &&
                        !field.state.meta.isValid;
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor={field.name}>
                            GSTIN (Optional)
                          </FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            value={field.state.value ?? ""}
                            onBlur={field.handleBlur}
                            onChange={(e) =>
                              field.handleChange(e.target.value.toUpperCase())
                            }
                            placeholder="22AAAAA0000A1Z5"
                            aria-invalid={isInvalid}
                            className="h-10 font-mono uppercase"
                          />
                          {isInvalid && (
                            <FieldError errors={field.state.meta.errors} />
                          )}
                        </Field>
                      );
                    }}
                  />
                </div>

                <form.Field
                  name="checkout.notes"
                  children={(field) => {
                    const isInvalid =
                      (field.state.meta.isTouched || field.state.meta.isDirty) &&
                      !field.state.meta.isValid;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>
                          Order Notes (Optional)
                        </FieldLabel>
                        <InputGroup>
                          <InputGroupTextarea
                            id={field.name}
                            name={field.name}
                            value={field.state.value ?? ""}
                            onBlur={field.handleBlur}
                            onChange={(e) => field.handleChange(e.target.value)}
                            placeholder="Any additional instructions or context..."
                            rows={3}
                            className="min-h-20 resize-none"
                            aria-invalid={isInvalid}
                          />
                        </InputGroup>
                        <FieldDescription>
                          Optional instructions included with this order.
                        </FieldDescription>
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

          {/* Step 3: Document Uploads from requiredDocuments */}
          {step === 3 && (
            <div className="space-y-5">
              <form.Field
                name="documents"
                children={(field) => {
                  const uploadedDocs = field.state.value ?? [];
                  const allRequiredUploaded = hasAllRequiredDocuments(
                    uploadedDocs,
                    docList
                  );
                  const isInvalid =
                    (field.state.meta.isTouched || field.state.meta.isDirty) &&
                    !field.state.meta.isValid;

                  return (
                    <Field data-invalid={isInvalid} className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <FieldLabel>Required Documents</FieldLabel>
                          <FieldDescription>
                            Upload each requested file in its accepted format.
                          </FieldDescription>
                        </div>
                        <span className="text-xs font-medium text-muted-foreground tabular-nums">
                          {uploadedDocs.length} / {docList.length} uploaded
                        </span>
                      </div>

                      {isLoadingDocs ? (
                        <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-border/70 p-8 text-xs text-muted-foreground">
                          <Loader2 className="size-4 animate-spin" />
                          Loading required documents...
                        </div>
                      ) : docList.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-border/70 p-6 text-center text-xs text-muted-foreground">
                          No documents are required for this service. You can
                          submit your order directly.
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {docList.map((reqDoc) => {
                            const matchedUpload = uploadedDocs.find(
                              (u) => u.name === reqDoc.name
                            );

                            return (
                              <div
                                key={reqDoc.id}
                                className="space-y-3 rounded-lg border border-border/60 bg-muted/20 p-4"
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-medium text-foreground">
                                        {reqDoc.name}
                                      </span>
                                      <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                                        {reqDoc.mimeType}
                                      </span>
                                      <span
                                        className={`rounded px-2 py-0.5 text-xs font-medium ${
                                          reqDoc.isRequired
                                            ? "bg-primary/10 text-primary"
                                            : "bg-muted text-muted-foreground"
                                        }`}
                                      >
                                        {reqDoc.isRequired
                                          ? "Required"
                                          : "Optional"}
                                      </span>
                                    </div>
                                    {reqDoc.description && (
                                      <p className="text-xs text-muted-foreground">
                                        {reqDoc.description}
                                      </p>
                                    )}
                                  </div>

                                  {matchedUpload && (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() =>
                                        handleRemoveDocument(reqDoc.name)
                                      }
                                      className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-destructive"
                                    >
                                      <Trash2 className="size-3.5" />
                                      Remove
                                    </Button>
                                  )}
                                </div>

                                {matchedUpload ? (
                                  <div className="flex items-center justify-between gap-2 rounded-md border border-border/60 bg-card px-3 py-2 text-xs">
                                    <div className="flex min-w-0 items-center gap-2">
                                      <FileCheck2 className="size-4 shrink-0 text-primary" />
                                      <span className="truncate font-medium">
                                        {matchedUpload.fileName}
                                      </span>
                                    </div>
                                    <span className="shrink-0 tabular-nums text-muted-foreground">
                                      {(matchedUpload.sizeBytes / 1024).toFixed(
                                        1
                                      )}{" "}
                                      KB
                                    </span>
                                  </div>
                                ) : (
                                  <FileUpload
                                    accept={reqDoc.mimeType}
                                    multiple={false}
                                    autoUpload
                                    onSuccess={(uploaded) =>
                                      handleDocumentUploaded(reqDoc, uploaded)
                                    }
                                  />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {!allRequiredUploaded && (
                        <p className="text-xs font-medium text-destructive">
                          Please upload all required documents before submitting
                          your order.
                        </p>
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
        </form>
      </CardContent>

      <Separator />

      <CardFooter className="flex flex-col gap-4 bg-muted/20 py-4">
        {/* Price Breakdown */}
        <div className="w-full rounded-lg border border-border/60 bg-card p-3">
          {isLoadingPrice ? (
            <div className="flex items-center justify-center gap-2 py-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Loading pricing breakdown...
            </div>
          ) : priceBreakdown ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {/* Merchant Pays (amount) */}
              <div className="flex flex-col">
                <span className="text-[11px] font-medium text-muted-foreground">
                  You Pay (Base Amount)
                </span>
                <span className="inline-flex items-center text-sm font-semibold tabular-nums text-foreground">
                  <IndianRupee className="size-3.5" />
                  {priceBreakdown.merchantPayable}
                </span>
              </div>

              {/* Commission (commValue) */}
              <div className="flex flex-col sm:border-x sm:border-border/60 sm:px-3">
                <span className="text-[11px] font-medium text-muted-foreground">
                  {priceBreakdown.commissionLabel}
                </span>
                <span className="inline-flex items-center text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  + <IndianRupee className="size-3.5" />
                  {priceBreakdown.commissionAmount}
                </span>
              </div>

              {/* Customer Pays Merchant (finalPrice) */}
              <div className="flex flex-col sm:items-end">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                  User Gives You (Final Price)
                </span>
                <span className="inline-flex items-center text-base font-bold tabular-nums text-foreground">
                  <IndianRupee className="size-4" />
                  {priceBreakdown.customerPayable}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-center text-xs text-muted-foreground">
              Pricing unavailable for this service
            </div>
          )}
        </div>

        {/* Navigation & Submit */}
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <form.Subscribe
            selector={(state) => [state.isSubmitting, state.isDirty]}
            children={([isSubmitting, isDirty]) => (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleReset}
                disabled={!isDirty || isSubmitting}
                className="gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-4" />
                Reset
              </Button>
            )}
          />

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
                  [isStepValid(state.values, step), state.isSubmitting] as const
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
                selector={(state) =>
                  [
                    !isLoadingDocs &&
                      createOrderStepMerchantSchema.safeParse(state.values)
                        .success &&
                      hasAllRequiredDocuments(state.values.documents, docList),
                    state.isSubmitting,
                  ] as const
                }
                children={([isFormValid, isSubmitting]) => (
                  <Button
                    type="submit"
                    form="merchant-order-form"
                    disabled={!isFormValid || isSubmitting}
                    onPointerDown={() => setCanSubmitForm(true)}
                    onClick={() => setCanSubmitForm(true)}
                    className="min-w-36 gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <ShoppingCartPlus className="size-4" />
                        Place Order
                      </>
                    )}
                  </Button>
                )}
              />
            )}
          </div>
        </div>
      </CardFooter>
    </Card>
  );
}