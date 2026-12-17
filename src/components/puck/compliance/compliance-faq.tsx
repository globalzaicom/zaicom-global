"use client";

import * as React from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { HelpCircle, ShieldCheck } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export type FaqEntry = {
  question: string;
  answer: string;
};

export type ComplianceFaqProps = {
  eyebrow?: string;
  heading: string;
  description?: string;
  allowMultipleOpen?: boolean;
  defaultOpenFirst?: boolean;
  faqs: FaqEntry[];
};

export function ComplianceFaq({
  eyebrow = "Compliance & Billing",
  heading,
  description,
  allowMultipleOpen = true,
  defaultOpenFirst = true,
  faqs,
}: ComplianceFaqProps) {
  const safeFaqs = React.useMemo(
    () => (Array.isArray(faqs) ? faqs : []),
    [faqs]
  );

  const [openItems, setOpenItems] = React.useState<string[]>(() =>
    defaultOpenFirst && safeFaqs.length > 0 ? ["faq-0"] : []
  );

  React.useEffect(() => {
    setOpenItems((prev) => {
      const validIds = new Set(safeFaqs.map((_, idx) => `faq-${idx}`));
      const filtered = prev.filter((id) => validIds.has(id));

      if (!defaultOpenFirst) {
        return filtered.filter((id) => id !== "faq-0");
      }

      if (safeFaqs.length > 0 && !filtered.includes("faq-0")) {
        return allowMultipleOpen ? ["faq-0", ...filtered] : ["faq-0"];
      }

      return allowMultipleOpen ? filtered : filtered.slice(0, 1);
    });
  }, [defaultOpenFirst, allowMultipleOpen, safeFaqs.length]);

  const handleValueChange = React.useCallback(
    (nextValue: string[]) => {
      if (allowMultipleOpen) {
        setOpenItems(nextValue);
      } else {
        setOpenItems(nextValue.slice(-1));
      }
    },
    [allowMultipleOpen]
  );

  return (
    <section
      aria-labelledby="compliance-faq-heading"
      className="relative w-full overflow-hidden bg-background px-4 py-16 sm:px-6 sm:py-20 lg:px-8"
    >
      {/* Subtle Top-Center Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-64 w-[520px] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-3xl">
        {/* Centered Header */}
        <div className="mb-10 flex flex-col items-center space-y-3 text-center sm:mb-12">
          {eyebrow ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1 text-[11px] font-semibold tracking-wider text-primary uppercase">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              <span>{eyebrow}</span>
            </span>
          ) : null}

          <h2
            id="compliance-faq-heading"
            className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl"
          >
            {heading}
          </h2>

          {description ? (
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {description}
            </p>
          ) : null}
        </div>

        {/* Centered FAQ Accordion */}
        {safeFaqs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-12 text-center">
            <div className="mb-3 flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <HelpCircle className="size-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-medium text-foreground">
              No FAQ items added yet
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Add questions in the editor panel to populate this section.
            </p>
          </div>
        ) : (
          <Accordion
            multiple={allowMultipleOpen}
            value={openItems}
            onValueChange={handleValueChange}
            className="w-full space-y-3"
          >
            {safeFaqs.map((faq, idx) => {
              const value = `faq-${idx}`;
              return (
                <AccordionItem
                  key={value}
                  value={value}
                  className="group overflow-hidden rounded-2xl border border-border/70 bg-card px-5 shadow-2xs transition-all duration-200 hover:border-primary/30 data-[open]:border-primary/30 data-[open]:bg-primary/[0.02] data-[open]:shadow-xs sm:px-6"
                >
                  <AccordionTrigger className="py-4.5 text-left text-[15px] font-semibold text-foreground transition-colors hover:text-primary hover:no-underline sm:py-5 sm:text-base [&[data-panel-open]>svg]:rotate-180 [&[data-panel-open]>svg]:text-primary">
                    <span className="pr-4 leading-snug">{faq.question}</span>
                  </AccordionTrigger>
                  <AccordionContent className="border-t border-border/50 pt-3.5 pb-5 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        )}
      </div>
    </section>
  );
}

export const ComplianceFaqBlock: ComponentConfig<ComplianceFaqProps> = {
  label: "Compliance FAQ",
  fields: {
    eyebrow: { type: "text", label: "Eyebrow Label" },
    heading: { type: "text", label: "Heading" },
    description: { type: "textarea", label: "Section Description" },
    allowMultipleOpen: {
      type: "radio",
      label: "Expandable Items",
      options: [
        { label: "Multiple open", value: true },
        { label: "One at a time", value: false },
      ],
    },
    defaultOpenFirst: {
      type: "radio",
      label: "First Item on Load",
      options: [
        { label: "Expanded", value: true },
        { label: "Collapsed", value: false },
      ],
    },
    faqs: {
      type: "array",
      label: "Questions & Answers",
      getItemSummary: (item) => item?.question || "FAQ Item",
      arrayFields: {
        question: { type: "text", label: "Question" },
        answer: { type: "textarea", label: "Answer" },
      },
      defaultItemProps: {
        question: "Can I update my details after placing an order?",
        answer:
          "Checkout details are saved as a snapshot per order; contact support if an adjustment is needed before filing.",
      },
    },
  },
  defaultProps: {
    eyebrow: "Compliance & Billing",
    heading: "Frequently Asked Questions",
    description:
      "Clear answers on order snapshots, GSTIN records, and filing status tracking.",
    allowMultipleOpen: true,
    defaultOpenFirst: true,
    faqs: [
      {
        question: "Why are checkout details saved per order?",
        answer:
          "Saving contact, address, and optional GSTIN details on each order keeps historical filings and invoices accurate even if your profile changes later.",
      },
      {
        question: "Where can I see updates on my compliance request?",
        answer:
          "Each order tracks its current state and full status history with timestamps and notes.",
      },
    ],
  },
  render: (props) => <ComplianceFaq {...props} />,
};