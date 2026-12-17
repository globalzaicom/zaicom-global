import type { ComponentConfig } from "@puckeditor/core";
import {
  ListCategory,
  type ListCategoryProps,
} from "@/components/category/list-category";

export type CategoryListPuckProps = Pick<
  ListCategoryProps,
  | "canCreate"
  | "canUpdate"
  | "canDelete"
  | "badgeText"
  | "title"
  | "description"
  | "searchPlaceholder"
  | "cardBadgeText"
  | "cardActionText"
  | "defaultDescription"
  | "showSearch"
  | "showCount"
  | "limit"
  | "columns"
>;

export const CategoryListBlock: ComponentConfig<CategoryListPuckProps> = {
  label: "Category Directory",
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
      label: "Show Category Count",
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
    cardBadgeText: {
      type: "text",
      label: "Card Badge Label",
    },
    cardActionText: {
      type: "text",
      label: "Card Footer CTA",
    },
    defaultDescription: {
      type: "textarea",
      label: "Fallback Card Description",
    },
    canCreate: {
      type: "radio",
      label: "Allow Creating Categories",
      options: [
        { label: "Yes", value: true },
        { label: "No", value: false },
      ],
    },
    canUpdate: {
      type: "radio",
      label: "Allow Editing Categories",
      options: [
        { label: "Yes", value: true },
        { label: "No", value: false },
      ],
    },
    canDelete: {
      type: "radio",
      label: "Allow Deleting Categories",
      options: [
        { label: "Yes", value: true },
        { label: "No", value: false },
      ],
    },
  },
  defaultProps: {
    badgeText: "Directory",
    title: "Browse Categories",
    description:
      "Discover topics, filter by keyword, and jump straight into what you need.",
    showSearch: true,
    searchPlaceholder: "Search categories...",
    showCount: true,
    columns: 3,
    limit: 12,
    cardBadgeText: "Category",
    cardActionText: "Explore services",
    defaultDescription:
      "Explore curated resources and items in this category.",
    canCreate: false,
    canUpdate: false,
    canDelete: false,
  },
  render: ({ puck, ...props }) => {
    return (
      <ListCategory
        {...props}
        isEditorPreview={puck.isEditing}
      />
    );
  },
};