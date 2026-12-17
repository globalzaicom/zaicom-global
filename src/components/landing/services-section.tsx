"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SERVICES } from "./data";

export function ServicesSection() {
  const [query, setQuery] = useState("");

  const filteredServices = SERVICES.filter(
    (s) =>
      s.title.toLowerCase().includes(query.toLowerCase()) ||
      s.description.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <section
      id="services"
      className="relative w-full overflow-hidden bg-background py-10 sm:py-12 lg:py-16"
    >
      {/* Right Ambient Primary Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 right-0 h-72 w-72 sm:h-96 sm:w-96 rounded-full bg-primary/15 blur-3xl"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading + Search Bar */}
        <div className="max-w-md space-y-4 mb-8 sm:mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
            Our Services
          </h2>

          <form
            onSubmit={(e) => e.preventDefault()}
            className="flex items-center rounded-xl border border-input bg-card p-1.5 shadow-xs focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20 transition-all"
          >
            <Search className="h-4 w-4 text-muted-foreground ml-2.5 shrink-0" />
            <Input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search GST, ITR, Company Registration..."
              className="border-0 shadow-none focus-visible:ring-0 text-xs sm:text-sm h-8 bg-transparent"
            />
            <Button
              type="submit"
              className="rounded-lg text-xs font-semibold px-3.5 sm:px-4 h-8 shrink-0"
            >
              Search
            </Button>
          </form>
        </div>

        {/* Service Cards Grid */}
        {filteredServices.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 relative z-10">
            {filteredServices.map((service) => {
              const Icon = service.icon;
              return (
                <Card
                  key={service.id}
                  className="group rounded-2xl border-border bg-card text-card-foreground shadow-2xs hover:shadow-md hover:border-primary/40 transition-all duration-200"
                >
                  <CardContent className="p-5 sm:p-6 space-y-3.5">
                    <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      <Icon className="h-5 w-5" />
                    </div>

                    <h3 className="font-bold text-sm sm:text-base text-foreground tracking-tight">
                      {service.title}
                    </h3>

                    <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed">
                      {service.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-8 text-center">
            <p className="text-sm text-muted-foreground">
              No services found matching &ldquo;{query}&rdquo;.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}