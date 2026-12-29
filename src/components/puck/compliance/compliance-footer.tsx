"use client";

import Link from "next/link";
import type { ComponentConfig } from "@puckeditor/core";
import { Brand, phone } from "@/components/landing/brand";

export type ComplianceFooterLink = {
  label: string;
  href: string;
};

export type ComplianceFooterColumn = {
  heading: string;
  links: ComplianceFooterLink[];
};

export interface ComplianceFooterProps {
  brandName?: string;
  tagline?: string;
  badgeText?: string;
  supportEmail?: string;
  disclaimerTitle?: string;
  disclaimerText?: string;
  showDisclaimer?: boolean;
  columns?: ComplianceFooterColumn[];
  legalLinks?: ComplianceFooterLink[];
  copyrightText?: string;
  isEditorPreview?: boolean;
}

const defaults = {
  brandName: "Zaicom Global",
  tagline: "Company registration, tax filing and accounting support across India.",
  badgeText: "",
  supportEmail: "",
  showDisclaimer: false,
  disclaimerTitle: "Regulatory & Filing Notice",
  disclaimerText:
    "Processing timelines and government approvals depend on statutory authorities and completeness of submitted documents. Order status history and payment records remain available in your account.",
  columns: [
    {
      heading: "Services",
      links: [
        { label: "All services", href: "/services" },
        { label: "Browse categories", href: "/categories" },
      ],
    },
    {
      heading: "Zaicom Global",
      links: [
        { label: "Become a partner", href: "/#franchise" },
        { label: "Sign in", href: "/auth/sign-in" },
      ],
    },
    {
      heading: "Get help",
      links: [
        { label: phone.label, href: phone.href },
        { label: "Common questions", href: "/#faq" },
      ],
    },
  ],
  legalLinks: [],
  copyrightText: "All rights reserved.",
} satisfies ComplianceFooterProps;

function FooterNavLink({
  href,
  label,
  isEditorPreview,
}: ComplianceFooterLink & { isEditorPreview: boolean }) {
  if (isEditorPreview || !href) return <span>{label}</span>;

  if (/^(tel:|mailto:|https?:)/i.test(href)) {
    return <a className="hover:underline" href={href}>{label}</a>;
  }

  return <Link className="hover:underline" href={href}>{label}</Link>;
}

export function ComplianceFooter({
  brandName = defaults.brandName,
  tagline = defaults.tagline,
  badgeText,
  supportEmail,
  disclaimerTitle = defaults.disclaimerTitle,
  disclaimerText = defaults.disclaimerText,
  showDisclaimer = defaults.showDisclaimer,
  columns = defaults.columns,
  legalLinks = defaults.legalLinks,
  copyrightText = defaults.copyrightText,
  isEditorPreview = false,
}: ComplianceFooterProps) {
  return (
    <footer id="contact" className="bg-[#082e28] text-white">
      <div className="mx-auto grid max-w-7xl gap-9 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-[2fr_1fr_1fr_1fr] lg:px-8">
        <div>
          {brandName === defaults.brandName ? (
            <div inert={isEditorPreview}>
              <Brand />
            </div>
          ) : (
            <p className="text-xl font-bold tracking-tight">{brandName}</p>
          )}
          {badgeText && (
            <p className="mt-3 text-xs font-semibold text-emerald-200">{badgeText}</p>
          )}
          {tagline && (
            <p className="mt-4 max-w-xs text-sm leading-6 text-emerald-50/75">
              {tagline}
            </p>
          )}
          {supportEmail && (
            <p className="mt-3 text-sm text-emerald-50/80 [overflow-wrap:anywhere]">
              <FooterNavLink
                label={supportEmail}
                href={`mailto:${supportEmail}`}
                isEditorPreview={isEditorPreview}
              />
            </p>
          )}
        </div>

        {columns?.map((column, index) => (
          <nav
            key={index}
            aria-label={column.heading}
            className="grid content-start gap-3 text-sm text-emerald-50/80"
          >
            <h2 className="mb-1 font-semibold text-white">{column.heading}</h2>
            {column.links?.map((link, linkIndex) => (
              <FooterNavLink
                key={linkIndex}
                {...link}
                isEditorPreview={isEditorPreview}
              />
            ))}
          </nav>
        ))}
      </div>

      {showDisclaimer && (disclaimerTitle || disclaimerText) && (
        <div className="mx-auto max-w-7xl px-4 pb-6 text-xs leading-5 text-emerald-50/75 sm:px-6 lg:px-8">
          {disclaimerTitle && <h2 className="font-semibold text-white">{disclaimerTitle}</h2>}
          {disclaimerText && <p>{disclaimerText}</p>}
        </div>
      )}

      <div className="mx-auto max-w-7xl border-t border-white/15 px-4 py-5 text-xs text-emerald-50/75 sm:px-6 lg:px-8">
        <p>© {brandName}. {copyrightText}</p>
        {!!legalLinks?.length && (
          <nav aria-label="Legal links" className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            {legalLinks.map((link, index) => (
              <FooterNavLink key={index} {...link} isEditorPreview={isEditorPreview} />
            ))}
          </nav>
        )}
      </div>
    </footer>
  );
}

export const ComplianceFooterBlock: ComponentConfig<ComplianceFooterProps> = {
  label: "Compliance Footer",
  fields: {
    brandName: {
      type: "text",
      label: "Brand / Desk Name",
    },
    badgeText: {
      type: "text",
      label: "Compliance Badge",
    },
    tagline: {
      type: "textarea",
      label: "Tagline",
    },
    supportEmail: {
      type: "text",
      label: "Support Email",
    },
    columns: {
      type: "array",
      label: "Footer Columns",
      arrayFields: {
        heading: { type: "text", label: "Column Heading" },
        links: {
          type: "array",
          label: "Links",
          arrayFields: {
            label: { type: "text", label: "Link Label" },
            href: { type: "text", label: "URL Path" },
          },
          defaultItemProps: {
            label: "Service Page",
            href: "/services",
          },
        },
      },
      defaultItemProps: {
        heading: "Resources",
        links: [{ label: "Browse Services", href: "/services" }],
      },
    },
    showDisclaimer: {
      type: "radio",
      label: "Compliance Notice",
      options: [
        { label: "Show", value: true },
        { label: "Hide", value: false },
      ],
    },
    disclaimerTitle: {
      type: "text",
      label: "Notice Heading",
    },
    disclaimerText: {
      type: "textarea",
      label: "Notice Text",
    },
    legalLinks: {
      type: "array",
      label: "Legal Links",
      arrayFields: {
        label: { type: "text", label: "Label" },
        href: { type: "text", label: "URL Path" },
      },
      defaultItemProps: {
        label: "Privacy Policy",
        href: "/privacy",
      },
    },
    copyrightText: {
      type: "text",
      label: "Copyright Suffix",
    },
  },
  defaultProps: defaults,
  render: ({ puck, ...props }) => (
    <ComplianceFooter {...props} isEditorPreview={puck.isEditing} />
  ),
};