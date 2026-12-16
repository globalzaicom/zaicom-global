import type { ComponentConfig } from "@puckeditor/core";
import { ListService, type ListServiceProps } from "@/components/service/list-service";

export type ServiceListPuckProps = Omit<
    ListServiceProps,
    "canCreate" | "canUpdate" | "isEditorPreview" | "isActive"
> & {
    statusFilter: "all" | "active" | "inactive";
};

export const ServiceListBlock: ComponentConfig<ServiceListPuckProps> = {
    label: "Service Directory",
    fields: {
        badgeText: {
            type: "text",
            label: "Header Badge",
        },
        title: {
            type: "text",
            label: "Heading",
        },
        description: {
            type: "textarea",
            label: "Subtitle",
        },
        slug: {
            type: "text",
            label: "Category Slug Filter (optional)",
        },
        statusFilter: {
            type: "select",
            label: "Service Status",
            options: [
                { label: "All Services", value: "all" },
                { label: "Active Only", value: "active" },
                { label: "Inactive Only", value: "inactive" },
            ],
        },
        showSearch: {
            type: "radio",
            label: "Show Search Bar",
            options: [
                { label: "Show", value: true },
                { label: "Hide", value: false },
            ],
        },
        searchPlaceholder: {
            type: "text",
            label: "Search Placeholder",
        },
        showCount: {
            type: "radio",
            label: "Show Service Count",
            options: [
                { label: "Show", value: true },
                { label: "Hide", value: false },
            ],
        },
        columns: {
            type: "select",
            label: "Desktop Grid Columns",
            options: [
                { label: "2 Columns", value: 2 },
                { label: "3 Columns", value: 3 },
                { label: "4 Columns", value: 4 },
            ],
        },
        limit: {
            type: "number",
            label: "Items Per Page",
            min: 3,
            max: 48,
        },
        cardActionText: {
            type: "text",
            label: "Card Footer CTA",
        },
        defaultDescription: {
            type: "textarea",
            label: "Fallback Card Description",
        },
    },
    defaultProps: {
        badgeText: "Directory",
        title: "Browse Services",
        description:
            "Explore available services, filter by keyword, and find the right solution for your needs.",
        slug: "",
        statusFilter: "active",
        showSearch: true,
        searchPlaceholder: "Search services...",
        showCount: true,
        columns: 3,
        limit: 12,
        cardActionText: "View service details",
        defaultDescription:
            "Explore details, offerings, and resources for this service.",
    },
    render: ({ puck, statusFilter, slug, ...props }) => {
        const isActive =
            statusFilter === "all" ? undefined : statusFilter === "active";

        return (
            <ListService
                {...props}
                slug={slug?.trim() || undefined}
                isActive={isActive}
                isEditorPreview={puck.isEditing}
            />
        );
    },
};