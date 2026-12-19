import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Phone, FileCheck2, Check } from "lucide-react";
import { phone } from "./brand";

export function HeroSection() {
  return (
    <section className="overflow-hidden bg-[#f4f9f6] text-[#102f29] dark:bg-[#0b241f] dark:text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 pt-12 sm:px-6 md:grid-cols-2 md:pt-0 lg:px-8">
        <div className="relative z-10 md:py-16 lg:py-20">
          <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-emerald-800 dark:text-emerald-300">
            <span className="h-0.5 w-8 bg-current" />
            Business services in India
          </p>
          <h1 className="mt-5 text-[clamp(2.4rem,4.6vw,4.2rem)] font-semibold leading-[1.06] tracking-[-0.055em]">
            GST, Income Tax and{" "}
            <span className="text-[#007a55] dark:text-emerald-300">
              Company Registration in India
            </span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-relaxed text-slate-600 lg:text-lg dark:text-emerald-50/80">
            Starting a company or filing your next return? Get help with the
            paperwork, from your first document to final submission.
          </p>
          <div className="mt-8 flex flex-wrap gap-3 text-sm font-semibold">
            <Link
              href="/services"
              className="inline-flex min-h-12 items-center gap-3 rounded-lg bg-[#007a55] px-5 text-white transition-colors hover:bg-emerald-900"
            >
              Explore services <ArrowRight size={17} aria-hidden />
            </Link>
            <a
              href={phone.href}
              className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-emerald-900/20 bg-white px-5 text-emerald-950 hover:border-emerald-700"
            >
              <Phone size={16} aria-hidden />
              Call us
            </a>
          </div>
        </div>
        <div
          aria-hidden
          className="relative isolate mx-auto aspect-[1.32] w-full max-w-[540px] self-end md:aspect-[1.04]"
        >
          <div className="absolute inset-x-[4%] bottom-0 aspect-square translate-y-[26%] md:translate-y-[13%] rounded-full bg-[#c4ebd9] ring-1 ring-emerald-700/20 outline outline-offset-[14px] outline-emerald-700/15 dark:bg-emerald-900" />
          <Image
            src="/images/hero-consultant.png"
            alt=""
            width={2496}
            height={1664}
            sizes="(min-width: 1200px) 780px, (min-width: 768px) 66vw, 112vw"
            preload
            className="absolute bottom-0 left-1/2 w-[115%] max-w-none -translate-x-1/2 md:w-[142%]"
          />
          <div className="absolute bottom-[13%] left-0 flex items-center gap-3 max-sm:scale-[0.8] origin-left rounded-xl bg-white p-3 text-sm text-emerald-950 shadow-[0_12px_36px_#092e2326] lg:p-4">
            <FileCheck2 className="size-10 rounded-lg bg-emerald-100 p-2 text-emerald-800" />
            <div>
              <p className="font-bold">Filing support</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-emerald-800">
                <Check size={14} />
                Document review
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
