"use client";

import { Combobox } from "@base-ui/react/combobox";
import { Check, Wrench } from "lucide-react";

import type { ServiceType } from "@/generated/prisma/enums";
import { cn } from "@/lib/utils";
import {
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemMedia,
    ItemTitle,
} from "@/components/ui/item";

export interface ServiceComboItemProps {
    id: string;
    name: string;
    slug: string;
    type: ServiceType;
    description?: string;
    className?: string;
}

export function ServiceItem({
                                id,
                                name,
                                slug,
                                type,
                                description,
                                className,
                            }: ServiceComboItemProps) {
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
                    <Wrench className="h-3.5 w-3.5" />
                </ItemMedia>

                <ItemContent className="min-w-0 flex-1 gap-0.5">
                    <div className="flex items-center gap-2">
                        <ItemTitle className="truncate">{name}</ItemTitle>
                        <span className="text-muted-foreground group-data-highlighted:text-accent-foreground/75 shrink-0 font-mono text-[11px]">
                            /{slug}
                        </span>
                    </div>

                    {description ? (
                        <ItemDescription className="group-data-highlighted:text-accent-foreground/85 line-clamp-2 text-xs">
                            {description}
                        </ItemDescription>
                    ) : null}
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