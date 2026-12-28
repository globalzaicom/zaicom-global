"use client";

import * as React from "react";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { addMinutes, format, isToday, startOfDay } from "date-fns";
import {
  ChevronDownIcon,
  Loader2,
  PhoneCall,
  RotateCcw,
} from "lucide-react";

import { OrderCombobox } from "@/components/combobox/order-combobox";
import { ServiceCombobox } from "@/components/combobox/service-combobox";
import { TimePicker } from "@/components/reui/time-picker";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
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
  InputGroupAddon,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/components/ui/toast";
import {
  createCallbackSchema,
  type CreateCallbackSchema,
} from "@/lib/types/callback";
import { useTRPC } from "@/trpc/client";

const CALLBACK_REASONS = [
  { label: "Quotation", value: "QUOTATION" },
  { label: "Merchant Registration", value: "MERCHANT_REGISTRATION" },
  { label: "General Query", value: "GENERAL_QUERY" },
  { label: "Order Support", value: "ORDER_SUPPORT" },
  { label: "Other", value: "OTHER" },
] as const satisfies ReadonlyArray<{
  label: string;
  value: CreateCallbackSchema["reason"];
}>;

type CallbackReason = CreateCallbackSchema["reason"];

function RequiredAsterisk() {
  return (
    <span className="ml-0.5 text-destructive" aria-hidden="true">
      *
    </span>
  );
}

function hasRequiredFieldsFilled(values: CreateCallbackSchema): boolean {
  const hasName = values.name.trim().length > 0;
  const hasPhone = values.phone.trim().length > 0;
  const hasPreferredAt = values.preferredAt instanceof Date;

  if (!hasName || !hasPhone || !hasPreferredAt) {
    return false;
  }

  switch (values.reason) {
    case "QUOTATION":
      return Boolean(values.serviceId?.trim());
    case "MERCHANT_REGISTRATION":
      return Boolean(values.businessName?.trim());
    case "ORDER_SUPPORT":
      return Boolean(values.orderId?.trim());
    case "GENERAL_QUERY":
    case "OTHER":
      return true;
  }
}

interface DatePickerTimeFieldProps {
  value: CreateCallbackSchema["preferredAt"];
  onChange: (value: CreateCallbackSchema["preferredAt"]) => void;
  onBlur?: () => void;
  isInvalid?: boolean;
}

function DatePickerTimeField({
  value,
  onChange,
  onBlur,
  isInvalid,
}: DatePickerTimeFieldProps) {
  const [open, setOpen] = React.useState(false);
  const [todayStart, setTodayStart] = React.useState<Date | undefined>(
    undefined
  );
  const [defaultTime, setDefaultTime] = React.useState("10:30:00");

  React.useEffect(() => {
    const current = new Date();
    setTodayStart(startOfDay(current));
    setDefaultTime(format(addMinutes(current, 15), "HH:mm:ss"));
  }, []);

  const timeValue = value ? format(value, "HH:mm:ss") : defaultTime;

  const combineDateAndTime = (datePart: Date, timeStr: string) => {
    const [hours = 10, minutes = 30, seconds = 0] = timeStr
      .split(":")
      .map(Number);
    const updated = new Date(datePart);
    updated.setHours(hours, minutes, seconds, 0);
    return updated;
  };

  const ensureFutureIfToday = (candidate: Date) => {
    const current = new Date();
    if (isToday(candidate) && candidate <= current) {
      return addMinutes(current, 1);
    }
    return candidate;
  };

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field data-invalid={isInvalid}>
        <FieldLabel htmlFor="callback-date">
          Preferred Date
          <RequiredAsterisk />
        </FieldLabel>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <Button
                type="button"
                variant="outline"
                id="callback-date"
                aria-invalid={isInvalid}
                className="h-10 w-full justify-between font-normal"
                onBlur={onBlur}
              >
                {value ? format(value, "PPP") : "Select date"}
                <ChevronDownIcon className="size-4 opacity-50" />
              </Button>
            }
          />
          <PopoverContent className="w-auto overflow-hidden p-0" align="start">
            <Calendar
              mode="single"
              selected={value}
              captionLayout="dropdown"
              defaultMonth={value ?? todayStart}
              disabled={todayStart ? { before: todayStart } : undefined}
              onSelect={(selectedDate) => {
                if (selectedDate) {
                  const combined = combineDateAndTime(selectedDate, timeValue);
                  onChange(ensureFutureIfToday(combined));
                } else {
                  onChange(undefined);
                }
                setOpen(false);
              }}
            />
          </PopoverContent>
        </Popover>
      </Field>

      <Field data-invalid={isInvalid}>
        <FieldLabel id="callback-time-label" htmlFor="callback-time">
          Preferred Time
          <RequiredAsterisk />
        </FieldLabel>
        <TimePicker
          id="callback-time"
          hourCycle={12}
          granularity="second"
          value={timeValue}
          onValueChange={(newTime) => {
            if (!newTime) return;
            const baseDate = value ?? new Date();
            const combined = combineDateAndTime(baseDate, newTime);
            onChange(ensureFutureIfToday(combined));
          }}
          aria-labelledby="callback-time-label"
          aria-invalid={isInvalid}
          className="h-10 w-full"
        />
      </Field>
    </div>
  );
}

interface CreateCallbackFormProps {
  defaultReason?: CallbackReason;
  onSuccess?: () => void;
}

export function CreateCallbackForm({
  defaultReason = "GENERAL_QUERY",
  onSuccess,
}: CreateCallbackFormProps) {
  const defaultValues: CreateCallbackSchema = {
    reason: defaultReason,
    name: "",
    phone: "",
    email: undefined,
    businessName: undefined,
    message: undefined,
    preferredAt: undefined,
    serviceId: undefined,
    orderId: undefined,
  };

  const trpc = useTRPC();
  const createCallbackMutation = useMutation(
    trpc.public.callback.createCallback.mutationOptions()
  );

  const form = useForm({
    defaultValues,
    validators: {
      onSubmit: createCallbackSchema,
    },
    onSubmit: async ({ value }) => {
      await toast.promise(createCallbackMutation.mutateAsync(value), {
        loading: "Submitting callback request...",
        success: "Callback requested successfully!",
        error: (err) =>
          `Error requesting callback: ${
            err instanceof Error ? err.message : "Something went wrong"
          }`,
      });
      form.reset();
      onSuccess?.();
    },
  });

  const handleReset = () => {
    form.reset();
  };

  return (
    <Card className="w-full max-w-xl overflow-hidden border-border/60 shadow-sm">
      <CardHeader className="space-y-1.5 bg-muted/30 pb-6">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
            <PhoneCall className="size-5" />
          </div>
          <div className="space-y-0.5">
            <CardTitle className="text-lg font-semibold tracking-tight">
              Request a Callback
            </CardTitle>
            <CardDescription className="text-sm">
              Share your details and preferred time, and our team will reach out.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <Separator />

      <CardContent className="pt-6">
        <form
          id="create-callback-form"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
        >
          <FieldGroup className="space-y-5">
            {/* Callback Reason Selector */}
            <form.Field name="reason">
              {(field) => {
                const isInvalid =
                  field.state.meta.isTouched && !field.state.meta.isValid;
                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>
                      Request Type
                      <RequiredAsterisk />
                    </FieldLabel>
                    <Select
                      value={field.state.value}
                      onValueChange={(val) => {
                        if (!val) return;
                        field.handleChange(val as CallbackReason);
                        form.setFieldValue("serviceId", undefined);
                        form.setFieldValue("orderId", undefined);
                        form.setFieldValue("businessName", undefined);
                      }}
                    >
                      <SelectTrigger
                        id={field.name}
                        aria-invalid={isInvalid}
                        className="h-10 w-full"
                      >
                        <SelectValue placeholder="Select request type" />
                      </SelectTrigger>
                      <SelectContent>
                        {CALLBACK_REASONS.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldDescription>
                      Choose the topic that best matches your inquiry.
                    </FieldDescription>
                    {isInvalid && (
                      <FieldError errors={field.state.meta.errors} />
                    )}
                  </Field>
                );
              }}
            </form.Field>

            {/* Conditional Fields Based on Reason */}
            <form.Subscribe selector={(state) => state.values.reason}>
              {(selectedReason) => (
                <>
                  {/* QUOTATION: ServiceCombobox (type="QUOTATION") */}
                  {selectedReason === "QUOTATION" && (
                    <form.Field name="serviceId">
                      {(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid;
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel>
                              Service
                              <RequiredAsterisk />
                            </FieldLabel>
                            <ServiceCombobox
                              type="QUOTATION"
                              value={field.state.value ?? ""}
                              onChange={(val) =>
                                field.handleChange(val || undefined)
                              }
                              onBlur={field.handleBlur}
                              placeholder="Select a service"
                            />
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        );
                      }}
                    </form.Field>
                  )}

                  {/* ORDER_SUPPORT: OrderCombobox */}
                  {selectedReason === "ORDER_SUPPORT" && (
                    <form.Field name="orderId">
                      {(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid;
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel>
                              Order
                              <RequiredAsterisk />
                            </FieldLabel>
                            <OrderCombobox
                              value={field.state.value ?? ""}
                              onChange={(val) =>
                                field.handleChange(val || undefined)
                              }
                              onBlur={field.handleBlur}
                              placeholder="Select an order"
                            />
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        );
                      }}
                    </form.Field>
                  )}

                  {/* MERCHANT_REGISTRATION: Business Name */}
                  {selectedReason === "MERCHANT_REGISTRATION" && (
                    <form.Field name="businessName">
                      {(field) => {
                        const isInvalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid;
                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={field.name}>
                              Business Name
                              <RequiredAsterisk />
                            </FieldLabel>
                            <Input
                              id={field.name}
                              name={field.name}
                              value={field.state.value ?? ""}
                              onBlur={field.handleBlur}
                              onChange={(e) =>
                                field.handleChange(e.target.value || undefined)
                              }
                              aria-invalid={isInvalid}
                              placeholder="Enter your business name"
                              autoComplete="organization"
                              className="h-10"
                            />
                            {isInvalid && (
                              <FieldError errors={field.state.meta.errors} />
                            )}
                          </Field>
                        );
                      }}
                    </form.Field>
                  )}

                  {/* Name / Full Name (all reasons) */}
                  <form.Field name="name">
                    {(field) => {
                      const isInvalid =
                        field.state.meta.isTouched && !field.state.meta.isValid;
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor={field.name}>
                            {selectedReason === "ORDER_SUPPORT"
                              ? "Full Name"
                              : "Name"}
                            <RequiredAsterisk />
                          </FieldLabel>
                          <Input
                            id={field.name}
                            name={field.name}
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(e) => field.handleChange(e.target.value)}
                            aria-invalid={isInvalid}
                            placeholder={
                              selectedReason === "ORDER_SUPPORT"
                                ? "Enter your full name"
                                : "Enter your name"
                            }
                            autoComplete="name"
                            className="h-10"
                          />
                          {isInvalid && (
                            <FieldError errors={field.state.meta.errors} />
                          )}
                        </Field>
                      );
                    }}
                  </form.Field>
                </>
              )}
            </form.Subscribe>

            {/* Mobile Number & Email (all reasons) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <form.Field name="phone">
                {(field) => {
                  const isInvalid =
                    field.state.meta.isTouched && !field.state.meta.isValid;
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>
                        Mobile Number
                        <RequiredAsterisk />
                      </FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="tel"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        aria-invalid={isInvalid}
                        placeholder="Enter mobile number"
                        autoComplete="tel"
                        className="h-10"
                      />
                      {isInvalid && (
                        <FieldError errors={field.state.meta.errors} />
                      )}
                    </Field>
                  );
                }}
              </form.Field>

              <form.Field name="email">
                {(field) => {
                  const isInvalid =
                    field.state.meta.isTouched && !field.state.meta.isValid;
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        type="email"
                        value={field.state.value ?? ""}
                        onBlur={field.handleBlur}
                        onChange={(e) =>
                          field.handleChange(e.target.value || undefined)
                        }
                        aria-invalid={isInvalid}
                        placeholder="Enter email address"
                        autoComplete="email"
                        className="h-10"
                      />
                      {isInvalid && (
                        <FieldError errors={field.state.meta.errors} />
                      )}
                    </Field>
                  );
                }}
              </form.Field>
            </div>

            {/* Preferred Date & Time (all reasons) */}
            <form.Field name="preferredAt">
              {(field) => {
                const isInvalid =
                  field.state.meta.isTouched && !field.state.meta.isValid;
                return (
                  <Field data-invalid={isInvalid}>
                    <DatePickerTimeField
                      value={field.state.value}
                      onChange={field.handleChange}
                      onBlur={field.handleBlur}
                      isInvalid={isInvalid}
                    />
                    {isInvalid && (
                      <FieldError errors={field.state.meta.errors} />
                    )}
                  </Field>
                );
              }}
            </form.Field>

            {/* Message (all reasons) */}
            <form.Field name="message">
              {(field) => {
                const isInvalid =
                  field.state.meta.isTouched && !field.state.meta.isValid;
                const charCount = (field.state.value ?? "").length;
                const maxChars = 500;

                return (
                  <Field data-invalid={isInvalid}>
                    <FieldLabel htmlFor={field.name}>Message</FieldLabel>
                    <InputGroup>
                      <InputGroupTextarea
                        id={field.name}
                        name={field.name}
                        value={field.state.value ?? ""}
                        onBlur={field.handleBlur}
                        onChange={(e) =>
                          field.handleChange(e.target.value || undefined)
                        }
                        placeholder="Write your message..."
                        rows={4}
                        maxLength={maxChars}
                        className="min-h-24 resize-none"
                        aria-invalid={isInvalid}
                      />
                      <InputGroupAddon
                        align="block-end"
                        className="justify-between border-t border-border/50 bg-muted/20 px-3 py-1.5"
                      >
                        <span className="text-xs text-muted-foreground">
                          Include any helpful context for your call
                        </span>
                        <InputGroupText
                          className={`tabular-nums text-xs ${
                            charCount >= maxChars
                              ? "font-medium text-destructive"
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
            </form.Field>
          </FieldGroup>
        </form>
      </CardContent>

      <Separator />

      <CardFooter className="flex items-center justify-end gap-2.5 bg-muted/20 py-4">
        <form.Subscribe
          selector={(state) => ({
            values: state.values,
            isSubmitting: state.isSubmitting,
            isDirty: state.isDirty,
          })}
        >
          {({ values, isSubmitting, isDirty }) => {
            const isRequiredComplete = hasRequiredFieldsFilled(values);
            const schemaValid = createCallbackSchema.safeParse(values).success;

            return (
              <>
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
                <Button
                  type="submit"
                  form="create-callback-form"
                  disabled={
                    !isRequiredComplete ||
                    !schemaValid ||
                    isSubmitting ||
                    createCallbackMutation.isPending
                  }
                  className="min-w-40 gap-2"
                >
                  {isSubmitting || createCallbackMutation.isPending ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <PhoneCall className="size-4" />
                      Request Callback
                    </>
                  )}
                </Button>
              </>
            );
          }}
        </form.Subscribe>
      </CardFooter>
    </Card>
  );
}