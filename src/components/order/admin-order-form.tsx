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
  createOrderStepAdminSchema,
  type CreateOrderStepAdminSchema,
} from "@/lib/types/order";
import { useTRPC } from "@/trpc/client";
import { RazorpayResponse } from "@/components/providers/razorpay-provider";
import { UserCombobox } from "@/components/combobox/user-combobox";
import { useRouter } from "next/navigation";
import { ServiceType } from "@/generated/prisma/enums";

interface AdminOrderFormProps {
  type: ServiceType;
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
  maxSizeBytes: number;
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

type StepKey = "users" | "checkout" | "pricing" | "documents";

function formatINR(val: unknown): string {
  const num = Number(val);
  if (Number.isNaN(num)) return String(val ?? "0.00");
  return num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatFileSize(bytes?: number | null): string | null {
  if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes <= 0) {
    return null;
  }

  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex++;
  }

  const formatted =
    unitIndex === 0
      ? String(Math.round(value))
      : value >= 10
        ? value.toFixed(1).replace(/\.0$/, "")
        : value.toFixed(2).replace(/\.?0+$/, "");

  return `${formatted} ${units[unitIndex]}`;
}

function calculateFinalPrice(
  amount: number,
  commType: "PERCENTAGE" | "FIXED",
  commValue: number
): number {
  const safeAmount = Number.isFinite(amount) && amount >= 0 ? amount : 0;
  const safeComm = Number.isFinite(commValue) && commValue >= 0 ? commValue : 0;
  const commission =
    commType === "PERCENTAGE" ? (safeAmount * safeComm) / 100 : safeComm;
  return Number((safeAmount + commission).toFixed(2));
}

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

export function AdminOrderForm({ type, serviceId }: AdminOrderFormProps) {
  const router = useRouter();
  const trpc = useTRPC();
  const [step, setStep] = useState<number>(1);
  const [canSubmitForm, setCanSubmitForm] = useState(false);

  const isQuantityService = type === "QUANTITY";
  const isQuotationService = type === "QUOTATION";

  const steps = useMemo(() => {
    const base: { key: StepKey; title: string; icon: React.ReactNode }[] = [
      {
        key: "users",
        title: "Select User",
        icon: <User className="size-4" />,
      },
      {
        key: "checkout",
        title: "Checkout Details",
        icon: <ShoppingCartPlus className="size-4" />,
      },
    ];

    if (isQuotationService) {
      base.push({
        key: "pricing",
        title: "Pricing",
        icon: <IndianRupee className="size-4" />,
      });
    }

    base.push({
      key: "documents",
      title: "Documents",
      icon: <Files className="size-4" />,
    });

    return base;
  }, [isQuotationService]);

  const currentStepKey = steps[step - 1]?.key ?? "users";

  const { data: requiredDocuments, isLoading: isLoadingDocs } = useQuery(
    trpc.public.document.getRequiredDocuments.queryOptions(serviceId)
  );

  const { data: currentPrice, isLoading: isLoadingPrice } = useQuery(
    trpc.public.price.getCurrentPrice.queryOptions(serviceId)
  );

  const createOrderMutation = useMutation(
    trpc.admin.order.createOrder.mutationOptions()
  );

  const verifyPaymentMutation = useMutation(
    trpc.protected.order.verifyPayment.mutationOptions()
  );

  const docList = (requiredDocuments ?? []) as RequiredDocumentItem[];

  const defaultValues: CreateOrderStepAdminSchema = {
    userId: "",
    merchantId: undefined,
    serviceId,
    quantity: 1,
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
    price: isQuotationService
      ? {
          amount: 0,
          commType: "PERCENTAGE",
          commValue: 0,
          finalPrice: 0,
          gst: 18,
        }
      : undefined,
  };

  const form = useForm({
    defaultValues,
    validators: {
      onChange: ({ value }) => {
        const result = createOrderStepAdminSchema.safeParse(value);
        return result.success
          ? undefined
          : result.error.issues.map((issue) => issue.message).join("; ");
      },
      onSubmit: ({ value }) => {
        const result = createOrderStepAdminSchema.safeParse(value);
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
        !createOrderStepAdminSchema.safeParse(value).success ||
        !hasAllRequiredDocuments(value.documents, docList)
      ) {
        return;
      }

      setCanSubmitForm(false);

      const payload: CreateOrderStepAdminSchema = {
        ...value,
        serviceId,
        quantity: isQuantityService ? value.quantity : 1,
        merchantId: value.merchantId?.trim() || undefined,
        price: isQuotationService ? value.price : undefined,
      };

      try {
        const order = await createOrderMutation.mutateAsync(payload);
        toast.add({
          type: "success",
          description: "Order created successfully!",
        });
        const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
        if (!key || !window.Razorpay) {
          toast.add({
            type: "error",
            description: "Razorpay not configured",
          });
          return;
        }
        const paymentObj = new window.Razorpay({
          key,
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
            form.setFieldValue("quantity", 1);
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

  // Keep `serviceId`, `quantity`, and `price` synced with props
  useEffect(() => {
    form.setFieldValue("serviceId", serviceId);
    if (!isQuantityService) {
      form.setFieldValue("quantity", 1);
    }
    if (!isQuotationService) {
      form.setFieldValue("price", undefined);
    } else if (!form.getFieldValue("price")) {
      form.setFieldValue("price", {
        amount: 0,
        commType: "PERCENTAGE",
        commValue: 0,
        finalPrice: 0,
        gst: 18,
      });
    }
    if (step > steps.length) {
      setStep(1);
    }
  }, [form, serviceId, isQuantityService, isQuotationService, step, steps.length]);

  const isStepValid = (
    values: CreateOrderStepAdminSchema,
    stepNumber: number
  ) => {
    const key = steps[stepNumber - 1]?.key;
    if (key === "users") {
      return (
        values.userId.trim().length > 0 &&
        createOrderStepAdminSchema.pick({ userId: true, merchantId: true }).safeParse(values).success
      );
    }
    if (key === "checkout") {
      return createOrderStepAdminSchema
        .pick({ checkout: true, quantity: true })
        .safeParse(values).success;
    }
    if (key === "pricing") {
      if (!values.price) return false;
      const schemaOk = createOrderStepAdminSchema
        .pick({ price: true })
        .safeParse(values).success;
      return schemaOk && values.price.amount > 0;
    }
    if (key === "documents") {
      const schemaOk = createOrderStepAdminSchema
        .pick({ documents: true })
        .safeParse(values).success;
      return schemaOk && hasAllRequiredDocuments(values.documents, docList);
    }
    return createOrderStepAdminSchema.safeParse(values).success;
  };

  const handleNextStep = () => {
    if (!isStepValid(form.state.values, step)) {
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
    form.setFieldValue("quantity", 1);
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

  const syncFinalPrice = (
    amount: number,
    commType: "PERCENTAGE" | "FIXED",
    commValue: number
  ) => {
    const finalPrice = calculateFinalPrice(amount, commType, commValue);
    form.setFieldValue("price.finalPrice", finalPrice);
  };

  return (
    <Card className="w-full max-w-2xl overflow-hidden border-border/60 shadow-sm">
      <CardHeader className="space-y-4 bg-muted/30 pb-6">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
            <ShoppingCartPlus className="size-5" />
          </div>
          <div className="space-y-0.5">
            <CardTitle className="text-lg font-semibold tracking-tight">
              Create Admin Order
            </CardTitle>
            <CardDescription className="text-sm">
              Select a customer, optionally assign a merchant, enter billing
              details, and upload required documents.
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
                key={item.key}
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
          id="admin-order-form"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!canSubmitForm || step !== steps.length) {
              return;
            }
            if (
              createOrderStepAdminSchema.safeParse(form.state.values).success &&
              hasAllRequiredDocuments(form.state.values.documents, docList)
            ) {
              void form.handleSubmit();
            }
          }}
        >
          {/* Step 1: Select User & Optional Merchant */}
          {currentStepKey === "users" && (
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
                          placeholder="Search and select a customer..."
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

                <form.Field
                  name="merchantId"
                  children={(field) => {
                    const isInvalid =
                      (field.state.meta.isTouched || field.state.meta.isDirty) &&
                      !field.state.meta.isValid;

                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>
                          Assign Merchant (Optional)
                        </FieldLabel>
                        <UserCombobox
                          value={field.state.value ?? ""}
                          onChange={(selectedMerchantId) => {
                            field.handleChange(
                              selectedMerchantId || undefined
                            );
                            field.handleBlur();
                          }}
                          role="merchant"
                          placeholder="Search and select a merchant..."
                          className="w-full"
                        />
                        <FieldDescription>
                          Optionally link this order to a merchant account.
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
          {currentStepKey === "checkout" && (
            <div className="space-y-5">
              <FieldGroup className="space-y-5">
                {isQuantityService && (
                  <form.Field
                    name="quantity"
                    children={(field) => {
                      const isInvalid =
                        (field.state.meta.isTouched ||
                          field.state.meta.isDirty) &&
                        !field.state.meta.isValid;
                      return (
                        <Field data-invalid={isInvalid} className="max-w-48">
                          <FieldLabel htmlFor={field.name}>Quantity</FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            type="number"
                            min={1}
                            step={1}
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(e) => {
                              const next = Number.parseInt(e.target.value, 10);
                              field.handleChange(
                                Number.isNaN(next) ? 1 : Math.max(1, next)
                              );
                            }}
                            aria-invalid={isInvalid}
                            className="h-10 tabular-nums"
                          />
                          <FieldDescription>
                            Enter the number of units to order.
                          </FieldDescription>
                          {isInvalid && (
                            <FieldError errors={field.state.meta.errors} />
                          )}
                        </Field>
                      );
                    }}
                  />
                )}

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

          {/* Step 3 (QUOTATION only): Custom Pricing */}
          {currentStepKey === "pricing" && isQuotationService && (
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
                            Base Amount (₹)
                          </FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            type="number"
                            min={0}
                            step="0.01"
                            value={field.state.value ?? 0}
                            onBlur={field.handleBlur}
                            onChange={(e) => {
                              const next = Number.parseFloat(e.target.value);
                              const amount = Number.isNaN(next) ? 0 : next;
                              field.handleChange(amount);
                              const p = form.getFieldValue("price");
                              syncFinalPrice(
                                amount,
                                p?.commType ?? "PERCENTAGE",
                                p?.commValue ?? 0
                              );
                            }}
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
                            GST Rate (%)
                          </FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            type="number"
                            min={0}
                            max={100}
                            step="0.01"
                            value={field.state.value ?? 0}
                            onBlur={field.handleBlur}
                            onChange={(e) => {
                              const next = Number.parseFloat(e.target.value);
                              const gst = Number.isNaN(next)
                                ? 0
                                : Math.min(100, Math.max(0, next));
                              field.handleChange(gst);
                            }}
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
                    name="price.commType"
                    children={(field) => (
                      <Field>
                        <FieldLabel htmlFor={field.name}>
                          Commission Type
                        </FieldLabel>
                        <select
                          id={field.name}
                          name={field.name}
                          value={field.state.value ?? "PERCENTAGE"}
                          onBlur={field.handleBlur}
                          onChange={(e) => {
                            const nextType = e.target.value as
                              | "PERCENTAGE"
                              | "FIXED";
                            field.handleChange(nextType);
                            const p = form.getFieldValue("price");
                            syncFinalPrice(
                              p?.amount ?? 0,
                              nextType,
                              p?.commValue ?? 0
                            );
                          }}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          <option value="PERCENTAGE">Percentage (%)</option>
                          <option value="FIXED">Fixed (₹)</option>
                        </select>
                      </Field>
                    )}
                  />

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
                            value={field.state.value ?? 0}
                            onBlur={field.handleBlur}
                            onChange={(e) => {
                              const next = Number.parseFloat(e.target.value);
                              const commValue = Number.isNaN(next) ? 0 : next;
                              field.handleChange(commValue);
                              const p = form.getFieldValue("price");
                              syncFinalPrice(
                                p?.amount ?? 0,
                                p?.commType ?? "PERCENTAGE",
                                commValue
                              );
                            }}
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

                <form.Field
                  name="price.finalPrice"
                  children={(field) => (
                    <Field>
                      <FieldLabel htmlFor={field.name}>
                        Final Price (Auto-calculated, excl. GST)
                      </FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="number"
                        readOnly
                        value={field.state.value ?? 0}
                        className="h-10 bg-muted/50 font-semibold tabular-nums"
                      />
                      <FieldDescription>
                        Automatically computed as Base Amount + Commission.
                      </FieldDescription>
                    </Field>
                  )}
                />
              </FieldGroup>
            </div>
          )}

          {/* Final Step: Document Uploads */}
          {currentStepKey === "documents" && (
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
                            const maxSizeLabel = formatFileSize(
                              reqDoc.maxSizeBytes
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
                                      {maxSizeLabel && (
                                        <span
                                          className="rounded bg-muted px-2 py-0.5 text-xs tabular-nums text-muted-foreground"
                                          title={`${reqDoc.maxSizeBytes.toLocaleString()} bytes`}
                                        >
                                          Max {maxSizeLabel}
                                        </span>
                                      )}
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
                                      {formatFileSize(matchedUpload.sizeBytes) ??
                                        `${(matchedUpload.sizeBytes / 1024).toFixed(1)} KB`}
                                    </span>
                                  </div>
                                ) : (
                                  <FileUpload
                                    accept={reqDoc.mimeType}
                                    maxSize={reqDoc.maxSizeBytes}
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
        <form.Subscribe
          selector={(state) => ({
            quantity: state.values.quantity,
            customPrice: state.values.price,
          })}
          children={({ quantity, customPrice }) => {
            const effectiveQuantity = isQuantityService
              ? Math.max(1, Number(quantity) || 1)
              : 1;

            const activePrice = isQuotationService ? customPrice : currentPrice;

            const baseAmount = activePrice
              ? (Number(activePrice.amount) || 0) * effectiveQuantity
              : null;
            const rawCommValue = activePrice
              ? Number(activePrice.commValue) || 0
              : 0;
            const rawGstRate = activePrice
              ? Math.min(
                  100,
                  Math.max(
                    0,
                    Number(
                      isQuotationService
                        ? customPrice?.gst ?? 0
                        : currentPrice?.gstRate ?? 0
                    )
                  )
                )
              : 0;

            const isPercentage = activePrice
              ? String(activePrice.commType).toUpperCase() === "PERCENTAGE"
              : false;

            const commissionRupees =
              baseAmount !== null
                ? isPercentage
                  ? (baseAmount * rawCommValue) / 100
                  : rawCommValue * effectiveQuantity
                : 0;

            const finalPriceRupees =
              baseAmount !== null ? baseAmount + commissionRupees : 0;

            const baseGstRupees =
              baseAmount !== null ? (baseAmount * rawGstRate) / 100 : 0;
            const baseWithGstRupees =
              baseAmount !== null ? baseAmount + baseGstRupees : 0;

            const finalGstRupees = (finalPriceRupees * rawGstRate) / 100;
            const customerGivesYouRupees = finalPriceRupees + finalGstRupees;

            const gstRateLabel = `${
              Number.isInteger(rawGstRate)
                ? rawGstRate
                : Number(rawGstRate.toFixed(2))
            }%`;

            const commissionLabel = isPercentage
              ? `Commission (${rawCommValue}%)`
              : `Commission (₹${formatINR(rawCommValue)} Fixed)`;

            return (
              <div className="w-full overflow-hidden rounded-xl border border-border bg-card shadow-2xs">
                {!isQuotationService && isLoadingPrice ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" />
                    Loading pricing breakdown...
                  </div>
                ) : baseAmount !== null ? (
                  <div className="divide-y divide-border">
                    <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                      <div className="flex items-center justify-between gap-3 bg-muted/30 px-4 py-3">
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-[11px] font-semibold tracking-wide text-foreground uppercase">
                            Base + GST ({gstRateLabel})
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground tabular-nums">
                            ₹{formatINR(baseAmount)} + ₹
                            {formatINR(baseGstRupees)} GST
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center text-base font-bold text-foreground tabular-nums">
                          <IndianRupee className="size-4" />
                          {formatINR(baseWithGstRupees)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 bg-primary/5 px-4 py-3">
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-[11px] font-semibold tracking-wide text-primary uppercase">
                            Total Payable
                          </p>
                          <p className="truncate text-[11px] text-muted-foreground tabular-nums">
                            Final ₹{formatINR(finalPriceRupees)} + ₹
                            {formatINR(finalGstRupees)} GST ({gstRateLabel})
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center text-lg font-bold text-foreground tabular-nums">
                          <IndianRupee className="size-4" />
                          {formatINR(customerGivesYouRupees)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 divide-x divide-border px-1 py-2.5">
                      <div className="flex flex-col items-start justify-center px-3">
                        <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                          {isQuantityService
                            ? `Base (${effectiveQuantity}×)`
                            : "Base"}
                        </span>
                        <span className="mt-0.5 inline-flex items-center text-xs font-semibold text-foreground tabular-nums sm:text-sm">
                          <IndianRupee className="size-3.5" />
                          {formatINR(baseAmount)}
                        </span>
                      </div>

                      <div className="flex flex-col items-center justify-center px-3 text-center">
                        <span className="truncate text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                          {commissionLabel}
                        </span>
                        <span className="mt-0.5 inline-flex items-center text-xs font-semibold text-foreground tabular-nums sm:text-sm">
                          +<IndianRupee className="size-3.5" />
                          {formatINR(commissionRupees)}
                        </span>
                      </div>

                      <div className="flex flex-col items-end justify-center px-3 text-right">
                        <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                          Final Price
                        </span>
                        <span className="mt-0.5 inline-flex items-center text-xs font-semibold text-primary tabular-nums sm:text-sm">
                          =<IndianRupee className="size-3.5" />
                          {formatINR(finalPriceRupees)}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-muted-foreground">
                    Pricing unavailable for this service
                  </div>
                )}
              </div>
            );
          }}
        />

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
                      createOrderStepAdminSchema.safeParse(state.values)
                        .success &&
                      hasAllRequiredDocuments(state.values.documents, docList),
                    state.isSubmitting,
                  ] as const
                }
                children={([isFormValid, isSubmitting]) => (
                  <Button
                    type="submit"
                    form="admin-order-form"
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