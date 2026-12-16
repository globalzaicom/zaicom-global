"use client";

import { useState } from "react";
import type { OrderRouterOutputs } from "@/server/api/routers/protected/order";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Building2,
  Calendar,
  Check,
  Copy,
  FileText,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  User,
} from "lucide-react";

interface OrderCheckoutProps {
  checkout: OrderRouterOutputs["getOrderTotalDetailsByOrderNumber"]["checkout"];
}

function formatSubmittedDate(value: Date | string | null | undefined): string {
  if (!value) return "Date unavailable";
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
}

function buildLocationLines(
    checkout: NonNullable<OrderCheckoutProps["checkout"]>
): string[] {
  const lines: string[] = [];

  if (checkout.addressLine1?.trim()) {
    lines.push(checkout.addressLine1.trim());
  }
  if (checkout.addressLine2?.trim()) {
    lines.push(checkout.addressLine2.trim());
  }

  const cityState = [checkout.city?.trim(), checkout.state?.trim()]
      .filter(Boolean)
      .join(", ");
  const pincode = checkout.pincode?.trim();

  if (cityState && pincode) {
    lines.push(`${cityState} - ${pincode}`);
  } else if (cityState) {
    lines.push(cityState);
  } else if (pincode) {
    lines.push(pincode);
  }

  if (checkout.country?.trim()) {
    lines.push(checkout.country.trim());
  }

  return lines;
}

export function OrderCheckout({ checkout }: OrderCheckoutProps) {
  const [copiedField, setCopiedField] = useState<"phone" | "email" | null>(
      null
  );

  if (!checkout) {
    return (
        <Card className="border-border/70 border-dashed shadow-sm">
          <CardContent className="text-muted-foreground py-8 text-center text-sm">
            No contact or checkout details available.
          </CardContent>
        </Card>
    );
  }

  const formattedDate = formatSubmittedDate(checkout.createdAt);
  const locationLines = buildLocationLines(checkout);
  const companyName = checkout.companyName?.trim();
  const gstin = checkout.gstin?.trim();
  const notes = checkout.notes?.trim();

  const handleCopy = async (field: "phone" | "email", value: string) => {
    if (!value || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 1800);
    } catch {
      // Ignore clipboard permission failures
    }
  };

  return (
      <Card className="border-border/70 overflow-hidden shadow-sm">
        <CardHeader className="bg-muted/25 border-b pb-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="space-y-1">
              <CardTitle className="text-base font-semibold">
                Contact &amp; Communication Details
              </CardTitle>
              <CardDescription className="flex items-center gap-1.5 text-xs">
                <Calendar className="h-3.5 w-3.5 shrink-0" />
                <span>Submitted on {formattedDate}</span>
              </CardDescription>
            </div>
            {companyName && (
                <Badge variant="secondary" className="max-w-[180px] truncate text-xs">
                  {companyName}
                </Badge>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-5 pt-5">
          {/* Primary Communication Details */}
          <div className="space-y-3.5 text-sm">
            <div className="flex items-start gap-3">
            <span className="bg-primary/10 text-primary mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
              <User className="h-4 w-4" />
            </span>
              <div className="min-w-0 flex-1">
                <p className="text-muted-foreground text-xs">Full Name</p>
                <p className="text-foreground truncate font-medium">
                  {checkout.fullName || "Not provided"}
                </p>
              </div>
            </div>

            {checkout.phone && (
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-3">
                <span className="bg-muted text-muted-foreground mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                  <Phone className="h-4 w-4" />
                </span>
                    <div className="min-w-0">
                      <p className="text-muted-foreground text-xs">Phone</p>
                      <a
                          href={`tel:${checkout.phone}`}
                          className="text-foreground font-medium underline-offset-4 hover:underline"
                      >
                        {checkout.phone}
                      </a>
                    </div>
                  </div>
                  <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="no-print text-muted-foreground hover:text-foreground h-8 w-8 shrink-0"
                      aria-label="Copy phone number"
                      onClick={() => void handleCopy("phone", checkout.phone)}
                  >
                    {copiedField === "phone" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                        <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
            )}

            {checkout.email && (
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-start gap-3">
                <span className="bg-muted text-muted-foreground mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
                  <Mail className="h-4 w-4" />
                </span>
                    <div className="min-w-0">
                      <p className="text-muted-foreground text-xs">Email</p>
                      <a
                          href={`mailto:${checkout.email}`}
                          className="text-foreground block truncate font-medium underline-offset-4 hover:underline"
                          title={checkout.email}
                      >
                        {checkout.email}
                      </a>
                    </div>
                  </div>
                  <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="no-print text-muted-foreground hover:text-foreground h-8 w-8 shrink-0"
                      aria-label="Copy email address"
                      onClick={() => void handleCopy("email", checkout.email)}
                  >
                    {copiedField === "email" ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                        <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
            )}
          </div>

          {/* Organization / Reference Info */}
          {(companyName || gstin) && (
              <>
                <Separator />
                <div className="grid gap-3.5 sm:grid-cols-2 text-sm">
                  {companyName && (
                      <div className="flex items-start gap-2.5">
                        <Building2 className="text-muted-foreground mt-0.5 h-4 w-4 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-muted-foreground text-xs">Organization</p>
                          <p className="text-foreground truncate font-medium">
                            {companyName}
                          </p>
                        </div>
                      </div>
                  )}

                  {gstin && (
                      <div className="flex items-start gap-2.5">
                        <FileText className="text-muted-foreground mt-0.5 h-4 w-4 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-muted-foreground text-xs">GSTIN</p>
                          <p className="text-foreground font-mono text-xs font-semibold uppercase tracking-wide">
                            {gstin}
                          </p>
                        </div>
                      </div>
                  )}
                </div>
              </>
          )}

          {/* Location Details */}
          {locationLines.length > 0 && (
              <>
                <Separator />
                <div className="flex items-start gap-2.5 text-sm">
                  <MapPin className="text-muted-foreground mt-0.5 h-4 w-4 shrink-0" />
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-muted-foreground text-xs">Location</p>
                    {locationLines.map((line, idx) => (
                        <p
                            key={idx}
                            className={
                              idx === locationLines.length - 1
                                  ? "text-muted-foreground text-xs"
                                  : "text-foreground"
                            }
                        >
                          {line}
                        </p>
                    ))}
                  </div>
                </div>
              </>
          )}

          {/* Additional Notes */}
          {notes && (
              <>
                <Separator />
                <div className="space-y-1.5">
                  <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
                    <MessageSquareText className="h-3.5 w-3.5 shrink-0" />
                    <span>Notes for Follow-up</span>
                  </div>
                  <div className="bg-muted/40 text-foreground rounded-lg border border-border/60 p-3 text-sm leading-relaxed whitespace-pre-line">
                    {notes}
                  </div>
                </div>
              </>
          )}
        </CardContent>
      </Card>
  );
}