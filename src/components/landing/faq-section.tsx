"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FAQS } from "./data";

export function FaqSection() {
  return (
    <section
      id="faq"
      className="mx-auto grid max-w-7xl scroll-mt-20 items-start gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[2fr_3fr] lg:gap-20 lg:px-8 lg:py-24"
    >
      <div>
        <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-emerald-800 dark:text-emerald-300">
          Help centre
        </p>
        <h2 className="max-w-sm text-4xl font-semibold tracking-tight sm:text-5xl">
          Frequently asked questions
        </h2>
      </div>
      <div>
        <Accordion className="w-full space-y-3">
          {FAQS.map((item, idx) => (
            <AccordionItem
              key={item.q}
              value={`faq-${idx}`}
              className="border-b border-border"
            >
              <AccordionTrigger className="py-5 text-left text-sm font-semibold text-foreground hover:no-underline sm:text-base">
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
