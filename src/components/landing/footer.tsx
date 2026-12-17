"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Phone, ArrowUpRight, Globe, HelpCircle } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const SERVICE_LINKS = [
  { label: "GST & TDS", href: "#services" },
  { label: "Income Tax", href: "#services" },
  { label: "Accounting", href: "#services" },
  { label: "Registrations & Licences", href: "#services" },
];

const PLATFORM_LINKS = [
  { label: "Franchise", href: "#franchise" },
  { label: "Customer / Partner", href: "/login" },
  { label: "Login", href: "/login" },
  { label: "Pricing", href: "#packages" },
  { label: "How it works", href: "#faq" },
];

export function Footer() {
  const [year, setYear] = useState<number | null>(null);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="w-full border-t bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand Column */}
          <div className="space-y-4 sm:col-span-2 lg:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-sm transition-transform group-hover:scale-105">
                ZG
              </div>
              <span className="text-lg font-extrabold tracking-tight text-foreground">
                ZAICOM GLOBAL
              </span>
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              A guided online desk for tax, legal coordination, registrations,
              funding readiness, and business operations.
            </p>

            <div className="pt-2">
              <Badge variant="secondary" className="gap-1.5 font-normal text-muted-foreground">
                <Globe className="h-3.5 w-3.5 text-primary" />
                India-wide digital service availability
              </Badge>
            </div>
          </div>

          {/* Services Links */}
          <div className="space-y-3 lg:col-span-2">
            <h4 className="text-sm font-semibold tracking-tight text-foreground">
              Services
            </h4>
            <ul className="flex flex-col space-y-1">
              {SERVICE_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className={cn(
                      buttonVariants({ variant: "link" }),
                      "h-auto p-0 text-sm font-normal text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform Links */}
          <div className="space-y-3 lg:col-span-2">
            <h4 className="text-sm font-semibold tracking-tight text-foreground">
              Platform
            </h4>
            <ul className="flex flex-col space-y-1">
              {PLATFORM_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className={cn(
                      buttonVariants({ variant: "link" }),
                      "h-auto p-0 text-sm font-normal text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Column */}
          <div className="space-y-4 lg:col-span-3">
            <h4 className="text-sm font-semibold tracking-tight text-foreground">
              Contact & Support
            </h4>

            <div className="flex flex-col gap-2.5">
              <a
                href="tel:9903584253"
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "w-full justify-start sm:w-auto"
                )}
              >
                <Phone className="mr-2 h-4 w-4" />
                9903584253
                <span className="ml-auto text-xs opacity-80 sm:ml-2">Direct</span>
              </a>

              <Link
                href="#contact"
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "w-full justify-start sm:w-auto"
                )}
              >
                <ArrowUpRight className="mr-2 h-4 w-4" />
                Request a Call
                <ArrowUpRight className="ml-auto h-3.5 w-3.5 opacity-60 sm:ml-2" />
              </Link>

              <Link
                href="#faq"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "w-fit px-2 text-muted-foreground hover:text-foreground"
                )}
              >
                <HelpCircle className="mr-2 h-4 w-4" />
                Frequently Asked Questions
              </Link>
            </div>
          </div>
        </div>

        <Separator className="my-8" />

        {/* Bottom Legal Bar */}
        <div className="flex flex-col items-center justify-between gap-4 text-xs text-muted-foreground sm:flex-row">
          <p>© {year ?? ""} Zaicom Global. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="#faq" className="hover:text-foreground transition-colors">
              Terms of Service
            </Link>
            <Link href="#faq" className="hover:text-foreground transition-colors">
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}