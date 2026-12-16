"use client";

import * as React from "react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import {
  ShieldAlert,
  ShieldCheck,
  Mail,
  CheckCircle2,
  AlertCircle,
  Calendar,
  UserCheck,
  AtSign,
  Copy,
  Check,
  Lock,
} from "lucide-react";
import type { OrderRouterOutputs } from "@/server/api/routers/protected/order";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export type OrderUser =
    OrderRouterOutputs["getOrderTotalDetailsByOrderNumber"]["user"];

export interface OrderUserProps {
  user: OrderUser;
  variant?: "customer" | "merchant";
  className?: string;
}

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.trim();
  if (!source) return "U";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function formatDate(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
  }).format(date);
}

function isUserCurrentlyBanned(user: NonNullable<OrderUser>, nowMs: number): boolean {
  if (!user.banned) return false;
  if (!user.banExpires) return true;
  const expires =
      user.banExpires instanceof Date
          ? user.banExpires
          : new Date(user.banExpires);
  if (Number.isNaN(expires.getTime())) return true;
  return expires.getTime() > nowMs;
}

interface BaseHintProps {
  label: string;
  children: React.ReactElement;
}

function BaseHint({ label, children }: BaseHintProps) {
  return (
      <BaseTooltip.Root>
        <BaseTooltip.Trigger render={children} />
        <BaseTooltip.Portal>
          <BaseTooltip.Positioner sideOffset={6} className="z-50">
            <BaseTooltip.Popup className="bg-popover text-popover-foreground ring-border rounded-md px-2.5 py-1.5 text-xs font-medium shadow-md ring-1">
              {label}
            </BaseTooltip.Popup>
          </BaseTooltip.Positioner>
        </BaseTooltip.Portal>
      </BaseTooltip.Root>
  );
}

export function OrderUserCard({
                                user,
                                variant = "customer",
                                className,
                              }: OrderUserProps) {
  const [copiedId, setCopiedId] = React.useState(false);
  const [nowMs] = React.useState(() => Date.now());

  if (!user) {
    return null;
  }

  const partyLabel = variant === "merchant" ? "Merchant" : "Customer";
  const primaryName =
      user.displayUsername?.trim() || user.name?.trim() || partyLabel;
  const formattedUsername = user.username?.trim()
      ? `@${user.username.trim().replace(/^@+/, "")}`
      : null;
  const formattedRole = user.role?.trim() || "user";
  const memberSince = formatDate(user.createdAt);
  const banExpiresFormatted = formatDate(user.banExpires);
  const isBanned = isUserCurrentlyBanned(user, nowMs);

  const handleCopyId = async () => {
    if (!user.id || typeof navigator === "undefined" || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(user.id);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
      <BaseTooltip.Provider>
        <Card
            className={cn(
                "border-border/70 bg-card overflow-hidden shadow-sm transition-colors",
                isBanned && "border-destructive/40",
                className
            )}
        >
          {/* Top status accent bar */}
          <div
              className={cn(
                  "h-1 w-full",
                  isBanned
                      ? "bg-destructive"
                      : "from-primary/75 via-primary/35 bg-gradient-to-r to-transparent"
              )}
          />

          <CardHeader className="bg-muted/20 border-b pb-4">
            <div className="flex items-center justify-between gap-2 pb-1">
            <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
              {partyLabel} Profile
            </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                    variant={
                      formattedRole.toLowerCase() === "user"
                          ? "secondary"
                          : "default"
                    }
                    className="h-5 px-2 text-[11px] font-medium capitalize"
                >
                  {formattedRole}
                </Badge>

                {user.twoFactorEnabled && (
                    <BaseHint label="Two-factor authentication enabled">
                      <Badge
                          variant="outline"
                          className="h-5 gap-1 border-emerald-500/30 bg-emerald-500/10 px-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
                      >
                        <Lock className="h-2.5 w-2.5" />
                        2FA
                      </Badge>
                    </BaseHint>
                )}
              </div>
            </div>

            <div className="flex min-w-0 items-center gap-3.5 pt-1">
              <div className="relative shrink-0">
                <Avatar className="border-border/60 ring-background h-12 w-12 border shadow-2xs ring-2">
                  <AvatarImage
                      src={user.image ?? undefined}
                      alt={primaryName}
                      className="object-cover"
                  />
                  <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                    {getInitials(primaryName, user.email)}
                  </AvatarFallback>
                </Avatar>

                <BaseHint
                    label={
                      user.emailVerified ? "Email verified" : "Email not verified"
                    }
                >
                <span
                    aria-label={
                      user.emailVerified ? "Verified email" : "Unverified email"
                    }
                    className={cn(
                        "ring-background absolute -right-0.5 -bottom-0.5 flex h-5 w-5 items-center justify-center rounded-full ring-2",
                        user.emailVerified
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    )}
                >
                  {user.emailVerified ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                      <AlertCircle className="h-3.5 w-3.5" />
                  )}
                </span>
                </BaseHint>
              </div>

              <div className="min-w-0 flex-1">
                <CardTitle className="truncate text-base font-semibold tracking-tight">
                  {primaryName}
                </CardTitle>

                <CardDescription className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  {formattedUsername && (
                      <span className="text-muted-foreground font-medium">
                    {formattedUsername}
                  </span>
                  )}
                  {formattedUsername && user.name && user.displayUsername && (
                      <span aria-hidden="true">•</span>
                  )}
                  {user.name && user.displayUsername && (
                      <span className="truncate">{user.name}</span>
                  )}
                  {!formattedUsername && (!user.name || !user.displayUsername) && (
                      <span className="truncate">{user.email}</span>
                  )}
                </CardDescription>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 pt-4">
            {isBanned && (
                <div
                    role="alert"
                    className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-3 text-xs"
                >
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="space-y-1">
                      <p className="font-semibold">Account Restricted / Banned</p>
                      <p className="text-destructive/90">
                        {user.banReason?.trim() ||
                            "This account has an active restriction. Review order risk before fulfilling."}
                      </p>
                      {banExpiresFormatted && (
                          <p className="text-destructive/80 text-[11px] font-medium">
                            Restriction expires: {banExpiresFormatted}
                          </p>
                      )}
                    </div>
                  </div>
                </div>
            )}

            {/* Core order-relevant user details */}
            <dl className="grid gap-3 text-sm">
              {/* Email */}
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span>Email</span>
                </dt>
                <dd className="flex min-w-0 items-center gap-1.5 text-right">
                  <a
                      href={`mailto:${user.email}`}
                      className="text-foreground truncate text-xs font-medium underline-offset-4 hover:underline"
                  >
                    {user.email}
                  </a>
                  <Badge
                      variant="outline"
                      className={cn(
                          "h-5 shrink-0 px-1.5 text-[10px] font-medium",
                          user.emailVerified
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                      )}
                  >
                    {user.emailVerified ? "Verified" : "Unverified"}
                  </Badge>
                </dd>
              </div>

              {/* Username */}
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                  <AtSign className="h-3.5 w-3.5 shrink-0" />
                  <span>Username</span>
                </dt>
                <dd className="text-foreground truncate text-xs font-medium">
                  {formattedUsername ?? (
                      <span className="text-muted-foreground italic">Not set</span>
                  )}
                </dd>
              </div>

              {/* Role */}
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                  <UserCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>Role</span>
                </dt>
                <dd>
                  <Badge
                      variant="secondary"
                      className="h-5 px-2 text-[11px] font-medium capitalize"
                  >
                    {formattedRole}
                  </Badge>
                </dd>
              </div>

              {/* Member / Customer tenure */}
              {memberSince && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      <span>{partyLabel} since</span>
                    </dt>
                    <dd className="text-foreground text-xs font-medium">
                      {memberSince}
                    </dd>
                  </div>
              )}

              {/* Account standing when not banned */}
              {!isBanned && (
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                      <span>Account status</span>
                    </dt>
                    <dd className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      Active
                    </dd>
                  </div>
              )}
            </dl>

            <Separator className="bg-border/60" />

            {/* User ID with one-click copy */}
            <div className="bg-muted/45 flex items-center justify-between gap-2 rounded-lg border border-border/50 px-3 py-2">
              <div className="min-w-0">
              <span className="text-muted-foreground block text-[10px] font-semibold tracking-wider uppercase">
                {partyLabel} ID
              </span>
                <code className="text-foreground/90 block truncate font-mono text-xs">
                  {user.id}
                </code>
              </div>

              <BaseHint label={copiedId ? "Copied!" : `Copy ${partyLabel} ID`}>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="no-print text-muted-foreground hover:text-foreground h-7 w-7 shrink-0"
                    onClick={() => void handleCopyId()}
                    aria-label={`Copy ${partyLabel} ID`}
                >
                  {copiedId ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                      <Copy className="h-3.5 w-3.5" />
                  )}
                </Button>
              </BaseHint>
            </div>
          </CardContent>
        </Card>
      </BaseTooltip.Provider>
  );
}