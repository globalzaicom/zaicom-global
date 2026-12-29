import type { Config } from "@puckeditor/core";
import {
  CategoryListBlock,
  type CategoryListPuckProps,
} from "@/components/puck/category/category-list-puck";
import {
  ServiceListBlock,
  type ServiceListPuckProps,
} from "@/components/puck/service/service-list-puck";
import {
  ComplianceHeroBlock,
  type ComplianceHeroProps,
} from "@/components/puck/compliance/compliance-hero";
import {
  ServicePricingCardBlock,
  type ServicePricingCardProps,
} from "@/components/puck/compliance/service-pricing-card";
import {
  ComplianceFaqBlock,
  type ComplianceFaqProps,
} from "@/components/puck/compliance/compliance-faq";
import {
  ComplianceCheckListBlock,
  type ComplianceCheckListProps,
} from "@/components/puck/compliance/compliance-checklist";

import {
  ComplianceFooterBlock,
  type ComplianceFooterProps
} from "@/components/puck/compliance/compliance-footer";

import {
  ComplianceProcessStepsBlock,
  type ComplianceProcessStepsProps
} from "@/components/puck/compliance/compliance-steps"

type Props = {
  CategoryList: CategoryListPuckProps;
  ServiceList: ServiceListPuckProps;
  ComplianceHero: ComplianceHeroProps;
  ServicePricingCard: ServicePricingCardProps;
  ComplianceFaq: ComplianceFaqProps;
  ComplianceCheckList:ComplianceCheckListProps;
  ComplianceFooter:ComplianceFooterProps;
  ComplianceSteps:ComplianceProcessStepsProps
};



type CategoryGroup = "directories" | "compliance";

type SeoFields = {
  title?: string;
  description?: string;
  ogImage?: string;
  noIndex?: boolean;
};

export const config: Config<Props, SeoFields, CategoryGroup> = {
  root: {
    fields: {
      title: { type: "text", label: "Search title (without brand)" },
      description: { type: "textarea", label: "Search description" },
      ogImage: { type: "text", label: "Social preview image URL" },
      noIndex: {
        type: "radio",
        label: "Search visibility",
        options: [
          { label: "Allow indexing", value: false },
          { label: "Hide from search", value: true },
        ],
      },
    },
  },
  categories: {
    directories: {
      title: "Directories & Listings",
      defaultExpanded: true,
      components: ["CategoryList", "ServiceList"],
    },
    compliance: {
      title: "Registration & Compliance",
      defaultExpanded: true,
      components: [
        "ComplianceHero",
          "ServicePricingCard",
          "ComplianceFaq",
          "ComplianceCheckList",
          "ComplianceFooter",
          "ComplianceSteps"
      ],
    },
  },
  components: {
    CategoryList: CategoryListBlock,
    ServiceList: ServiceListBlock,
    ComplianceHero: ComplianceHeroBlock,
    ServicePricingCard:ServicePricingCardBlock,
    ComplianceFaq:ComplianceFaqBlock,
    ComplianceCheckList:ComplianceCheckListBlock,
    ComplianceFooter:ComplianceFooterBlock,
    ComplianceSteps:ComplianceProcessStepsBlock
  },
};

export default config;