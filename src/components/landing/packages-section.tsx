import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PACKAGES } from "./data";

export function PackagesSection() {
  return (
    <section id="packages" className="w-full bg-background py-12 sm:py-14 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="space-y-3 mb-8 sm:mb-10">
          <Badge
            variant="secondary"
            className="rounded-md font-medium text-xs px-3 py-1"
          >
            Flexible engagement
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
            Packages that fit your needs
          </h2>
        </div>

        {/* 3 Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {PACKAGES.map((pkg) => (
            <Card
              key={pkg.name}
              className="rounded-2xl border-border bg-card text-card-foreground shadow-2xs flex flex-col justify-between"
            >
              <CardContent className="p-6 sm:p-7 flex flex-col h-full justify-between space-y-6">
                <div className="space-y-4">
                  {pkg.tag && (
                    <Badge
                      variant="secondary"
                      className="rounded-md text-[10px] font-semibold tracking-wider uppercase"
                    >
                      {pkg.tag}
                    </Badge>
                  )}

                  <h3 className="text-lg font-bold text-foreground">
                    {pkg.name}
                  </h3>

                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl sm:text-4xl font-extrabold text-foreground">
                      {pkg.price}
                    </span>
                    <span className="text-xs text-muted-foreground font-medium">
                      {pkg.unit}
                    </span>
                  </div>

                  <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed">
                    {pkg.description}
                  </p>

                  <ul className="space-y-2.5 pt-2">
                    {pkg.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-center gap-2 text-xs sm:text-[13px] text-muted-foreground"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Card Footer Buttons */}
                <div className="pt-4 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-end gap-2.5">
                  <Button
                    nativeButton={false}
                    render={<Link href="#contact" />}
                    variant="outline"
                    className="rounded-full px-4 h-9 text-xs font-semibold"
                  >
                    Talk to an Expert
                  </Button>
                  {pkg.showBuyNow && (
                    <Button
                      nativeButton={false}
                      render={<Link href="/checkout" />}
                      className="rounded-full px-5 h-9 text-xs font-semibold shadow-xs"
                    >
                      Buy Now
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Disclaimer */}
        <p className="text-[11px] sm:text-xs text-muted-foreground/80 mt-5 max-w-2xl leading-relaxed">
          *Illustrative starting price; not a confirmed tariff or government fee.
          Prices require review and approval before publishing commercially.
        </p>
      </div>
    </section>
  );
}