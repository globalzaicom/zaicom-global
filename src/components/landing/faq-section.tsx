"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { FAQS } from "./data";

export function FaqSection() {
  return (
    <section id="faq" className="w-full bg-background py-16 md:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-10 flex flex-col items-center space-y-3 text-center">
          <Badge variant="secondary" className="font-medium">
            Need clarity?
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Frequently asked questions
          </h2>
          <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
            Quick answers to common questions about our services, process, and
            pricing.
          </p>
        </div>

        {/* Accordion */}
        <Accordion  className="w-full space-y-3">
          {FAQS.map((item, idx) => (
            <AccordionItem
              key={item.q}
              value={`faq-${idx}`}
              className="rounded-xl border border-border bg-card px-5 shadow-xs transition-colors data-[state=open]:border-primary/40"
            >
              <AccordionTrigger className="py-4 text-left text-sm font-semibold text-foreground hover:no-underline sm:text-base">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="pb-5 text-sm leading-relaxed text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}