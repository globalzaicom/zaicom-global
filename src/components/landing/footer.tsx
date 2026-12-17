import Link from "next/link";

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
  return (
    <footer className="w-full border-t border-border bg-muted/40 text-foreground py-10 sm:py-12 lg:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-8">
          {/* Brand Column: full width on mobile/tablet, 5 cols on desktop */}
          <div className="sm:col-span-2 lg:col-span-5 space-y-3.5 sm:space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-full bg-primary text-primary-foreground font-bold text-xs sm:text-sm flex items-center justify-center shrink-0 shadow-xs">
                ZG
              </div>
              <span className="font-extrabold tracking-tight text-foreground text-base sm:text-lg">
                ZAICOM GLOBAL
              </span>
            </Link>

            <p className="text-xs sm:text-sm text-muted-foreground max-w-sm leading-relaxed">
              A guided online desk for tax, legal coordination, registrations,
              funding readiness and business operations.
            </p>

            <div className="space-y-1 pt-1 text-xs sm:text-sm">
              <p className="font-semibold text-foreground">Call:</p>
              <a
                href="tel:9903584253"
                className="inline-block text-muted-foreground hover:text-foreground underline-offset-4 hover:underline transition-colors py-0.5"
              >
                9903584253
              </a>
            </div>
          </div>

          {/* Services Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="font-bold text-xs sm:text-sm text-foreground tracking-wide">
              Services
            </h4>
            <ul className="space-y-2 sm:space-y-2.5 text-xs sm:text-[13px] text-muted-foreground">
              {SERVICE_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="inline-block py-0.5 hover:text-foreground transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="font-bold text-xs sm:text-sm text-foreground tracking-wide">
              Platform
            </h4>
            <ul className="space-y-2 sm:space-y-2.5 text-xs sm:text-[13px] text-muted-foreground">
              {PLATFORM_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="inline-block py-0.5 hover:text-foreground transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Column */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-bold text-xs sm:text-sm text-foreground tracking-wide">
              Contact
            </h4>
            <ul className="space-y-2 sm:space-y-2.5 text-xs sm:text-[13px] text-muted-foreground">
              <li>
                <a
                  href="tel:9903584253"
                  className="inline-block py-0.5 hover:text-foreground transition-colors"
                >
                  9903584253 • Direct
                </a>
              </li>
              <li>
                <a
                  href="tel:9903584253"
                  className="inline-block py-0.5 hover:text-foreground transition-colors"
                >
                  Call
                </a>
              </li>
              <li>
                <Link
                  href="#contact"
                  className="inline-block py-0.5 hover:text-foreground transition-colors"
                >
                  Request a Call
                </Link>
              </li>
              <li>
                <Link
                  href="#faq"
                  className="inline-block py-0.5 hover:text-foreground transition-colors"
                >
                  FAQs
                </Link>
              </li>
              <li className="text-muted-foreground/80 pt-1 leading-relaxed">
                India-wide digital service availability.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}