"use client";

import { useId } from "react";
import Link from "next/link";
import type { ComponentConfig } from "@puckeditor/core";
import { ArrowUpRight } from "lucide-react";

export type ProcessStep = {
  title: string;
  description?: string;
  note?: string;
};

export type ComplianceProcessStepsProps = {
  eyebrow?: string;
  heading: string;
  description?: string;
  steps: ProcessStep[];
  appearance?: "emerald" | "plain";
  ctaLabel?: string;
  ctaHref?: string;
  isEditorPreview?: boolean;
};

const defaults: ComplianceProcessStepsProps = {
  eyebrow: "How it works",
  heading: "From application to filing",
  description: "See what you need to provide and what our team handles along the way.",
  appearance: "emerald",
  ctaLabel: "Explore services",
  ctaHref: "/services",
  steps: [
    {
      title: "Choose your service",
      description: "Review the fees and the documents you’ll need before you start.",
      note: "You",
    },
    {
      title: "Share your details",
      description: "Fill in the application and upload the documents on your checklist.",
      note: "You",
    },
    {
      title: "We review your application",
      description: "Our team checks the details and contacts you if anything is missing.",
      note: "Our team",
    },
    {
      title: "We file and share updates",
      description: "Once everything is ready, we submit the application. You can follow its progress in your orders.",
      note: "Our team",
    },
  ],
};

function RouteIllustration() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 420 150"
      fill="none"
      className="pointer-events-none mt-8 hidden w-full @[52rem]:block"
    >
      {Array.from({ length: 17 }, (_, i) => (
        <path
          key={i}
          d={`M-10 ${62 + 5 * i} C115 ${-68 + 10 * i} 200 ${238 - 6 * i} 435 ${54 + 5 * i}`}
          stroke="#78dcb7"
          strokeOpacity=".16"
        />
      ))}
      <path
        d="M54 100 C110 100 116 38 180 54 S263 142 361 31"
        stroke="#c2f7ce"
        strokeWidth="2"
        strokeDasharray="4 7"
        strokeLinecap="round"
      />
      {[[54, 100], [180, 54], [275, 85], [361, 31]].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="13" fill="#0b4339" stroke="#95ddb4" />
          <circle cx={x} cy={y} r="5" fill="#c2f7ce" />
        </g>
      ))}
    </svg>
  );
}

export function ComplianceProcessSteps({
  eyebrow,
  heading,
  description,
  steps,
  appearance = "emerald",
  ctaLabel,
  ctaHref,
  isEditorPreview = false,
}: ComplianceProcessStepsProps) {
  const headingId = useId();
  const featured = appearance === "emerald";
  const items = (steps ?? []).filter((step) => step?.title?.trim());
  const href = ctaHref?.trim();
  const actionClass = featured
    ? "bg-[#c2f7ce] text-[#082e28] hover:bg-white"
    : "bg-[#082e28] text-white hover:bg-emerald-800 dark:bg-emerald-200 dark:text-emerald-950";
  const action = (
    <>
      {ctaLabel}
      <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
    </>
  );

  if (!items.length && !isEditorPreview) return null;

  return (
    <section
      aria-labelledby={headingId}
      className="@container mx-auto max-w-7xl px-4 py-16 text-foreground sm:px-6 lg:px-8 lg:py-24"
    >
      <div className="grid items-start gap-10 [overflow-wrap:anywhere] @[52rem]:grid-cols-[2fr_3fr] @[52rem]:gap-14 @[68rem]:gap-20">
        <header className={featured ? "overflow-hidden rounded-3xl bg-[#082e28] text-white" : ""}>
          <div className={featured ? "p-6 @[28rem]:p-9 @[52rem]:pb-0" : ""}>
            {eyebrow && (
              <p className={`mb-4 text-xs font-bold tracking-[0.16em] uppercase ${featured ? "text-[#c2f7ce]" : "text-emerald-800 dark:text-emerald-300"}`}>
                {eyebrow}
              </p>
            )}
            <h2 id={headingId} className="max-w-sm text-4xl leading-[1.09] font-semibold tracking-tight text-balance @[64rem]:text-5xl">
              {heading}
            </h2>
            {description && (
              <p className={`mt-5 max-w-md text-base leading-7 whitespace-pre-line ${featured ? "text-emerald-50/80" : "text-muted-foreground"}`}>
                {description}
              </p>
            )}
            {ctaLabel?.trim() && href && /^(?:\/(?![\/\\])|#|https?:\/\/|mailto:|tel:)/i.test(href) && (
              <div className="mt-7">
                {isEditorPreview ? (
                  <span className={`inline-flex items-center gap-3 rounded-full px-5 py-3 text-sm font-semibold ${actionClass}`}>
                    {action}
                  </span>
                ) : (
                  <Link href={href} className={`inline-flex items-center gap-3 rounded-full px-5 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 ${actionClass}`}>
                    {action}
                  </Link>
                )}
              </div>
            )}
          </div>
          {featured && <RouteIllustration />}
        </header>

        {items.length ? (
          <ol role="list" className="min-w-0 @[52rem]:py-2">
            {items.map((step, index) => (
              <li key={index} className="relative grid grid-cols-[auto_1fr] gap-4 pb-9 last:pb-0 @[32rem]:gap-6">
                {index < items.length - 1 && (
                  <span aria-hidden="true" className="absolute top-13 bottom-1 left-6 border-l border-dashed border-emerald-800/35 dark:border-emerald-200/40" />
                )}
                <span aria-hidden="true" className="grid size-12 place-items-center rounded-full border border-emerald-800/15 bg-[#ecf8f1] text-sm font-bold text-emerald-900 tabular-nums dark:border-emerald-300/20 dark:bg-emerald-300/10 dark:text-emerald-200">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lg leading-7 font-semibold tracking-tight @[32rem]:text-xl">
                      {step.title}
                    </h3>
                    {step.note?.trim() && (
                      <span className="max-w-full rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground">
                        {step.note}
                      </span>
                    )}
                  </div>
                  {step.description && (
                    <p className="mt-2 max-w-xl text-[15px] leading-6 whitespace-pre-line text-muted-foreground">
                      {step.description}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
            Add a step with a title in the Puck editor to show this section.
          </p>
        )}
      </div>
    </section>
  );
}

export const ComplianceProcessStepsBlock: ComponentConfig<ComplianceProcessStepsProps> = {
  label: "Process steps",
  fields: {
    eyebrow: { type: "text", label: "Small heading" },
    heading: { type: "text", label: "Heading" },
    description: { type: "textarea", label: "Introduction" },
    appearance: {
      type: "radio",
      label: "Heading style",
      options: [
        { label: "Emerald panel", value: "emerald" },
        { label: "Plain", value: "plain" },
      ],
    },
    steps: {
      type: "array",
      label: "Steps",
      getItemSummary: (step) => step?.title || "New step",
      arrayFields: {
        title: { type: "text", label: "Step title" },
        description: { type: "textarea", label: "Details" },
        note: { type: "text", label: "Optional label (owner or duration)" },
      },
      defaultItemProps: { title: "New step", description: "", note: "" },
    },
    ctaLabel: { type: "text", label: "Button text (leave blank to hide)" },
    ctaHref: { type: "text", label: "Button link (e.g. /services)" },
  },
  defaultProps: defaults,
  render: ({ puck, ...props }) => (
    <ComplianceProcessSteps {...props} isEditorPreview={puck.isEditing} />
  ),
};
