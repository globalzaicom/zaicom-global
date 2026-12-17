"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { UserButton } from "@/components/auth/user/user-button"

const NAV_LINKS = [
  { label: "Services", href: "/services" },
  { label: "Categories", href: "/categories" },
  { label: "Franchise", href: "#franchise" },
  { label: "About Us", href: "#faq" },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="h-9 w-9 rounded-full bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center shadow-xs">
            ZG
          </div>
          <span className="font-extrabold tracking-tight text-foreground text-base sm:text-lg">
            ZAICOM GLOBAL
          </span>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium text-muted-foreground">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="hover:text-primary transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Action Buttons */}
        <div className="hidden sm:flex items-center gap-2.5">
          {/* <Link
            href="/auth/sign-in"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "rounded-full px-5 h-9 text-xs font-semibold text-foreground dark:text-white"
            )}
          >
            Login
          </Link> */}
          <UserButton size="icon" />
          <Link
            href="#contact"
            className={cn(
              buttonVariants({ variant: "default" }),
              "rounded-full px-5 h-9 text-xs font-semibold shadow-xs"
            )}
          >
            Talk to an Expert
          </Link>
        </div>

        {/* Mobile Menu Toggle */}
        <Button
          variant="ghost"
          size="icon"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden h-9 w-9 rounded-full"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-background px-4 pt-3 pb-5 space-y-4">
          <nav className="flex flex-col space-y-1 text-sm font-medium text-muted-foreground">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-muted hover:text-foreground transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex flex-col sm:hidden gap-2 pt-2 border-t border-border">
            <Link
              href="/auth/sign-in"
              onClick={() => setMobileOpen(false)}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "w-full rounded-full h-9 text-xs font-semibold"
              )}
            >
              Login
            </Link>
            <Link
              href="#contact"
              onClick={() => setMobileOpen(false)}
              className={cn(
                buttonVariants({ variant: "default" }),
                "w-full rounded-full h-9 text-xs font-semibold shadow-xs"
              )}
            >
              Talk to an Expert
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}