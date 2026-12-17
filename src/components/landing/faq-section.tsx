"use client";

import { ChevronDown } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FAQS } from "./data";

export function FaqSection() {
  return (
    <section id="faq" className="py-14 md:py-20 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <div className="text-center space-y-2 mb-8">
          <p className="text-xs font-medium text-slate-400">Need clarity?</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#2d323e] tracking-tight">
            Frequently asked questions
          </h2>
        </div>

        <Accordion className="space-y-3 border-none">
          {FAQS.map((item, idx) => (
            <AccordionItem
              key={item.q}
              value={`faq-${idx}`}
              className="rounded-xl border border-slate-200/90 bg-white px-4 data-[open]:border-[#7364e8]/40"
            >
              <AccordionTrigger className="py-3.5 text-left text-xs sm:text-sm font-medium text-slate-700 hover:no-underline justify-start gap-2.5 [&>svg]:hidden group">
                <ChevronDown className="h-4 w-4 text-slate-400 shrink-0 transition-transform duration-200 group-data-[panel-open]:rotate-180" />
                <span>{item.q}</span>
              </AccordionTrigger>
              <AccordionContent className="pb-4 pl-6.5 text-xs sm:text-sm text-slate-500 leading-relaxed">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}