import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PARTNER_PERKS } from "./data";

export function PartnerBanner() {
  return (
    <section
      id="franchise"
      className="w-full bg-background py-10 sm:py-12 lg:py-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl sm:rounded-3xl bg-primary text-primary-foreground p-6 sm:p-10 lg:p-12 shadow-md">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs sm:text-sm font-semibold text-primary-foreground/85">
                Grow with our partner network
              </p>

              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
                Build a professional services business in your region.
              </h2>

              <p className="text-xs sm:text-sm lg:text-base text-primary-foreground/85 max-w-xl leading-relaxed">
                Partner with a central service platform for customer onboarding,
                service coordination, training resources and transparent partner
                settlements.
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-2">
                <Button
                  nativeButton={false}
                  render={<Link href="/franchise/apply" />}
                  variant="secondary"
                  className="rounded-full px-6 h-10 font-semibold text-xs sm:text-sm shadow-xs"
                >
                  Apply as Franchise Partner
                </Button>
                <Button
                  nativeButton={false}
                  render={<Link href="/auth/sign-in" />}
                  variant="outline"
                  className="rounded-full px-6 h-10 border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground font-semibold text-xs sm:text-sm"
                >
                  Partner Login
                </Button>
              </div>
            </div>

            {/* Right Glassmorphic Card */}
            <div className="lg:col-span-5">
              <div className="rounded-xl sm:rounded-2xl border border-primary-foreground/15 bg-primary-foreground/10 backdrop-blur-md p-5 sm:p-6 space-y-3.5">
                <h3 className="font-bold text-sm sm:text-base text-primary-foreground">
                  Partner enablement
                </h3>

                <ul className="space-y-2 sm:space-y-2.5">
                  {PARTNER_PERKS.map((perk) => (
                    <li
                      key={perk}
                      className="flex items-start sm:items-center gap-2.5 text-xs sm:text-[13px] text-primary-foreground/90"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground/80 shrink-0 mt-1.5 sm:mt-0" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>

                <p className="text-[10px] sm:text-[11px] text-primary-foreground/75 pt-2 leading-relaxed">
                  No guaranteed income. Partner terms and professional boundaries
                  apply.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}