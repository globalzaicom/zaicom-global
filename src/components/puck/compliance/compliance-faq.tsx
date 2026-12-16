"use client";

import * as React from "react";
import type { ComponentConfig } from "@puckeditor/core";
import { ShieldCheck } from "lucide-react";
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
            className="w-full px-4 py-12 sm:px-6 lg:px-10 xl:px-12"
        >
            <div className="mb-8 w-full space-y-2.5">
                {eyebrow ? (
                    <div className="text-muted-foreground inline-flex items-center gap-1.5 text-xs font-medium tracking-wider uppercase">
                        <ShieldCheck className="text-primary size-4" aria-hidden="true" />
                        <span>{eyebrow}</span>
                    </div>
                ) : null}

                <h2
                    id="compliance-faq-heading"
                    className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl"
                >
                    {heading}
                </h2>

                {description ? (
                    <p className="text-muted-foreground max-w-3xl text-sm leading-relaxed sm:text-base">
                        {description}
                    </p>
                ) : null}
            </div>

            {safeFaqs.length === 0 ? (
                <div className="border-border/70 bg-muted/30 text-muted-foreground w-full rounded-xl border p-6 text-sm">
                    No FAQ items added yet. Add questions in the editor panel to populate
                    this section.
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
                                className="border-border/80 bg-card data-[open]:border-border data-[open]:bg-muted/20 w-full overflow-hidden rounded-xl border px-5 shadow-2xs transition-colors"
                            >
                                <AccordionTrigger className="text-foreground hover:text-foreground py-4 text-left text-base font-semibold hover:no-underline [&[data-panel-open]>svg]:rotate-180">
                                    <span className="pr-4">{faq.question}</span>
                                </AccordionTrigger>
                                <AccordionContent className="text-muted-foreground pt-0 pb-4 text-sm leading-relaxed">
                                    {faq.answer}
                                </AccordionContent>
                            </AccordionItem>
                        );
                    })}
                </Accordion>
            )}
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