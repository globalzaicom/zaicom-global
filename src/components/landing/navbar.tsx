"use client";

import * as React from "react";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Briefcase,
  FolderOpen,
  Loader2,
  Menu,
  X,
} from "lucide-react";
import { useTRPC } from "@/trpc/client";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { cn } from "@/lib/utils";
import { UserButton } from "@/components/auth/user/user-button";

const SIMPLE_LINKS = [
  { label: "Franchise", href: "#franchise" },
  { label: "About Us", href: "#faq" },
];

const DEFAULT_DESCRIPTION =
  "Explore details, filings, and compliance support.";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const trpc = useTRPC();

  const categoriesQuery = useQuery(
    trpc.public.category.filterCategories.queryOptions({
      limit: 6,
      direction: "forward",
    })
  );

  const servicesQuery = useQuery(
    trpc.public.service.filterServices.queryOptions({
      limit: 6,
      direction: "forward",
      isActive: true,
    })
  );

  const categories = categoriesQuery.data?.categories ?? [];
  const services = servicesQuery.data?.services ?? [];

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

        {/* Desktop Base UI Navigation Menu */}
        <NavigationMenu className="hidden md:flex">
          <NavigationMenuList>
            {/* Services Dropdown */}
            <NavigationMenuItem>
              <NavigationMenuTrigger className="bg-transparent text-muted-foreground hover:text-primary">
                Services
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <div className="w-[460px] lg:w-[580px] p-2">
                  {servicesQuery.isLoading ? (
                    <div className="flex items-center gap-2 py-8 px-4 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      <span>Loading services...</span>
                    </div>
                  ) : services.length === 0 ? (
                    <p className="py-6 px-4 text-sm text-muted-foreground">
                      No services available right now.
                    </p>
                  ) : (
                    <ul className="grid gap-1 md:grid-cols-2">
                      {services.map((service) => (
                        <ListItem
                          key={service.id}
                          title={service.name}
                          href={`/services/${service.slug}`}
                          icon={<Briefcase className="h-4 w-4" />}
                        >
                          {service.description ?? DEFAULT_DESCRIPTION}
                        </ListItem>
                      ))}
                    </ul>
                  )}

                  <div className="mt-1 flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2.5 text-xs">
                    <span className="text-muted-foreground">
                      Need GST, ITR, or incorporation help?
                    </span>
                    <Link
                      href="/services"
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      All Services
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </NavigationMenuContent>
            </NavigationMenuItem>

            {/* Categories Dropdown */}
            <NavigationMenuItem>
              <NavigationMenuTrigger className="bg-transparent text-muted-foreground hover:text-primary">
                Categories
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <div className="w-[460px] lg:w-[580px] p-2">
                  {categoriesQuery.isLoading ? (
                    <div className="flex items-center gap-2 py-8 px-4 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      <span>Loading categories...</span>
                    </div>
                  ) : categories.length === 0 ? (
                    <p className="py-6 px-4 text-sm text-muted-foreground">
                      No categories available right now.
                    </p>
                  ) : (
                    <ul className="grid gap-1 md:grid-cols-2">
                      {categories.map((category) => (
                        <ListItem
                          key={category.id}
                          title={category.name}
                          href={`/categories/${category.slug}/services`}
                          icon={<FolderOpen className="h-4 w-4" />}
                        >
                          {category.description ?? DEFAULT_DESCRIPTION}
                        </ListItem>
                      ))}
                    </ul>
                  )}

                  <div className="mt-1 flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2.5 text-xs">
                    <span className="text-muted-foreground">
                      Browse every compliance category
                    </span>
                    <Link
                      href="/categories"
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      All Categories
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </NavigationMenuContent>
            </NavigationMenuItem>

            {/* Direct Links */}
            {SIMPLE_LINKS.map((item) => (
              <NavigationMenuItem key={item.label}>
                <NavigationMenuLink
                  className={cn(
                    navigationMenuTriggerStyle(),
                    "bg-transparent text-muted-foreground hover:text-primary"
                  )}
                  render={<Link href={item.href}>{item.label}</Link>}
                />
              </NavigationMenuItem>
            ))}
          </NavigationMenuList>
        </NavigationMenu>

        {/* Desktop Action Buttons */}
        <div className="hidden sm:flex items-center gap-2.5">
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
          className="md:hidden h-9 w-9 rounded-full text-foreground"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-background px-4 pt-3 pb-5 space-y-4">
          <nav className="flex flex-col space-y-4 text-sm font-medium text-muted-foreground">
            <div className="space-y-1">
              <div className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-foreground/70">
                Services
              </div>
              {services.map((service) => (
                <Link
                  key={service.id}
                  href={`/services/${service.slug}`}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-start gap-2.5 rounded-lg px-3 py-2 hover:bg-muted transition-colors"
                >
                  <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <div className="truncate font-medium text-foreground">
                      {service.name}
                    </div>
                    <p className="line-clamp-1 text-xs text-muted-foreground">
                      {service.description ?? DEFAULT_DESCRIPTION}
                    </p>
                  </div>
                </Link>
              ))}
              <Link
                href="/services"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-1.5 text-xs font-semibold text-primary hover:underline"
              >
                View all services →
              </Link>
            </div>

            <div className="space-y-1">
              <div className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-foreground/70">
                Categories
              </div>
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/categories/${category.slug}/services`}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-start gap-2.5 rounded-lg px-3 py-2 hover:bg-muted transition-colors"
                >
                  <FolderOpen className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <div className="truncate font-medium text-foreground">
                      {category.name}
                    </div>
                    <p className="line-clamp-1 text-xs text-muted-foreground">
                      {category.description ?? DEFAULT_DESCRIPTION}
                    </p>
                  </div>
                </Link>
              ))}
              <Link
                href="/categories"
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-1.5 text-xs font-semibold text-primary hover:underline"
              >
                View all categories →
              </Link>
            </div>

            <div className="border-t border-border pt-2 space-y-1">
              {SIMPLE_LINKS.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-3 py-2 hover:bg-muted hover:text-foreground transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>

          <div className="flex flex-col sm:hidden gap-2.5 pt-3 border-t border-border">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-medium text-muted-foreground">
                Account
              </span>
              <UserButton size="icon" />
            </div>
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

function ListItem({
  title,
  children,
  href,
  icon,
  ...props
}: React.ComponentPropsWithoutRef<"li"> & {
  title: string;
  href: string;
  icon: React.ReactNode;
}) {
  return (
    <li {...props}>
      <NavigationMenuLink
        render={
          <Link
            href={href}
            className="group flex items-start gap-3 select-none rounded-lg p-3 leading-none no-underline outline-none transition-colors hover:bg-accent focus:bg-accent"
          />
        }
      >
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          {icon}
        </div>
        <div className="min-w-0 space-y-1">
          <div className="truncate text-sm font-medium leading-none text-foreground group-hover:text-accent-foreground">
            {title}
          </div>
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {children}
          </p>
        </div>
      </NavigationMenuLink>
    </li>
  );
}