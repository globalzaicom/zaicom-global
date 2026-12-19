import Link from "next/link";
import { Brand, phone } from "./brand";

export function Footer() {
  return (
    <footer id="contact" className="bg-[#082e28] text-white">
      <div className="mx-auto grid max-w-7xl gap-9 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-[2fr_1fr_1fr_1fr] lg:px-8">
        <div>
          <Brand />
          <p className="mt-4 max-w-xs text-sm leading-6 text-emerald-50/75">
            Company registration, tax filing and accounting support across
            India.
          </p>
        </div>
        <nav
          aria-label="Services"
          className="grid content-start gap-3 text-sm text-emerald-50/80"
        >
          <h2 className="mb-1 font-semibold text-white">Services</h2>
          <Link className="hover:underline" href="/services">
            All services
          </Link>
          <Link className="hover:underline" href="/categories">
            Browse categories
          </Link>
        </nav>
        <nav
          aria-label="Accounts"
          className="grid content-start gap-3 text-sm text-emerald-50/80"
        >
          <h2 className="mb-1 font-semibold text-white">Zaicom Global</h2>
          <Link className="hover:underline" href="/#franchise">
            Become a partner
          </Link>
          <Link className="hover:underline" href="/auth/sign-in">
            Sign in
          </Link>
        </nav>
        <div className="grid content-start gap-3 text-sm text-emerald-50/80">
          <h2 className="mb-1 font-semibold text-white">Get help</h2>
          <a className="hover:underline" href={phone.href}>
            {phone.label}
          </a>
          <Link className="hover:underline" href="/#faq">
            Common questions
          </Link>
        </div>
      </div>
      <p className="mx-auto max-w-7xl border-t border-white/15 px-4 py-5 text-xs text-emerald-50/75 sm:px-6 lg:px-8">
        © Zaicom Global. All rights reserved.
      </p>
    </footer>
  );
}
