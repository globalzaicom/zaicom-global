"use client";

import * as React from "react";
import type { ComponentConfig } from "@puckeditor/core";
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
  eyebrow = "Help centre",
  heading,
  description,
  allowMultipleOpen = false,
  defaultOpenFirst = false,
  faqs,
}: ComplianceFaqProps) {
  const headingId = React.useId();
  const safeFaqs = Array.isArray(faqs) ? faqs : [];
  const [openItems, setOpenItems] = React.useState<string[]>(() =>
    defaultOpenFirst && safeFaqs.length ? ["faq-0"] : []
  );

  React.useEffect(() => {
    setOpenItems((prev) => {
      const validIds = new Set(Array.from({ length: safeFaqs.length }, (_, i) => `faq-${i}`));
      const remaining = prev.filter((id) => validIds.has(id) && id !== "faq-0");
      const next = defaultOpenFirst && safeFaqs.length
        ? ["faq-0", ...remaining]
        : remaining;
      return allowMultipleOpen ? next : next.slice(0, 1);
    });
  }, [defaultOpenFirst, allowMultipleOpen, safeFaqs.length]);

  return (
    <section
      id="faq"
      aria-labelledby={headingId}
      className="mx-auto grid max-w-7xl scroll-mt-20 items-start gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[2fr_3fr] lg:gap-20 lg:px-8 lg:py-24"
    >
      <div>
        {eyebrow && (
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-emerald-800 dark:text-emerald-300">
            {eyebrow}
          </p>
        )}
        <h2 id={headingId} className="max-w-sm text-4xl font-semibold tracking-tight sm:text-5xl">
          {heading}
        </h2>
        {description && (
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>
        )}
      </div>

      <div>
        {safeFaqs.length ? (
          <Accordion
            multiple={allowMultipleOpen}
            value={openItems}
            onValueChange={(next: string[]) =>
              setOpenItems(allowMultipleOpen ? next : next.slice(-1))
            }
            className="w-full space-y-3"
          >
            {safeFaqs.map((item, idx) => (
              <AccordionItem
                key={idx}
                value={`faq-${idx}`}
                className="border-b border-border"
              >
                <AccordionTrigger className="py-5 text-left text-sm font-semibold text-foreground hover:no-underline sm:text-base">
                  {item.question}
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-sm leading-relaxed text-muted-foreground">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        ) : (
          <p className="border-b border-border py-5 text-sm text-muted-foreground">
            No FAQ items added yet
          </p>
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
          "Checkout details are saved with each order. Contact support if you need a change before filing.",
      },
    },
  },
  defaultProps: {
    eyebrow: "Help centre",
    heading: "Frequently asked questions",
    description: "",
    allowMultipleOpen: false,
    defaultOpenFirst: false,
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
