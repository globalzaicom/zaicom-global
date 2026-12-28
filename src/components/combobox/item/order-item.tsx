"use client";

import { Combobox } from "@base-ui/react/combobox";
import { Check, Package } from "lucide-react";

import type { OrderState } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";
import {
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemMedia,
    ItemTitle,
} from "@/components/ui/item";

export interface OrderComboItemProps {
    id: string;
    serviceName: string;
    orderNumber: number;
    status: OrderState;
    className?: string;
}

const ORDER_STATUS_STYLES: Record<OrderState, string> = {
    PLACED: "bg-muted text-muted-foreground",
    PAID: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
    IN_PROGRESS: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    COMPLETED: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
    CANCELLED: "bg-destructive/15 text-destructive",
};

const ORDER_STATUS_LABELS: Record<OrderState, string> = {
    PLACED: "Placed",
    PAID: "Paid",
    IN_PROGRESS: "In Progress",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
};

export function OrderItem({
                              id,
                              serviceName,
                              orderNumber,
                              status,
                              className,
                          }: OrderComboItemProps) {
    return (
        <Combobox.Item
            value={id}
            className={cn(
                "group relative cursor-pointer rounded-lg outline-none select-none",
                "data-highlighted:bg-accent data-highlighted:text-accent-foreground",
                "data-selected:font-medium",
                "data-disabled:pointer-events-none data-disabled:opacity-50",
                className
            )}
        >
            <Item
                variant="default"
                size="sm"
                className="w-full items-start gap-2.5 px-2.5 py-2 transition-colors"
            >
                <ItemMedia
                    variant="icon"
                    className="bg-primary/10 text-primary group-data-highlighted:bg-primary group-data-highlighted:text-primary-foreground mt-0.5 transition-colors"
                >
                    <Package className="h-3.5 w-3.5" />
                </ItemMedia>

                <ItemContent className="min-w-0 flex-1 gap-0.5">
                    <div className="flex items-center gap-2">
                        <ItemTitle className="truncate">{serviceName}</ItemTitle>
                        <span className="text-muted-foreground group-data-highlighted:text-accent-foreground/75 shrink-0 font-mono text-[11px]">
                            #{orderNumber}
                        </span>
                    </div>

                    <ItemDescription className="flex items-center gap-1.5 text-xs">
                        <span
                            className={cn(
                                "rounded px-1.5 py-0.5 font-mono text-[10px] font-medium transition-colors",
                                "group-data-highlighted:bg-accent-foreground/15 group-data-highlighted:text-accent-foreground",
                                ORDER_STATUS_STYLES[status]
                            )}
                        >
                            {ORDER_STATUS_LABELS[status]}
                        </span>
                    </ItemDescription>
                </ItemContent>

                <ItemActions className="mt-1">
                    <Combobox.ItemIndicator className="text-primary group-data-highlighted:text-accent-foreground flex h-4 w-4 items-center justify-center">
                        <Check className="h-3.5 w-3.5" />
                    </Combobox.ItemIndicator>
                </ItemActions>
            </Item>
        </Combobox.Item>
    );
}