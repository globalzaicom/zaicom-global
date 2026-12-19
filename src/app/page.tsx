import { TopBar } from "@/components/landing/top-bar";
import { Navbar } from "@/components/landing/navbar";
import { HeroSection } from "@/components/landing/hero-section";
import { ServicesSection } from "@/components/landing/services-section";
import { StatsStrip } from "@/components/landing/stats-strip";
// import { PackagesSection } from "@/components/landing/packages-section";
import { PartnerBanner } from "@/components/landing/partner-banner";
import { FaqSection } from "@/components/landing/faq-section";
import { Footer } from "@/components/landing/footer";
import { Suspense } from "react";
import { JsonLd } from "@/components/json-ld";
import { PublicCatalog } from "@/components/public-catalog";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default function Page() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 selection:bg-[#7364e8] selection:text-white">
      <JsonLd data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Organization",
            "@id": `${SITE_URL}/#organization`,
            name: SITE_NAME,
            url: `${SITE_URL}/`,
            logo: `${SITE_URL}/images/apple-touch-icon.png`,
          },
          {
            "@type": "WebSite",
            name: SITE_NAME,
            url: `${SITE_URL}/`,
            publisher: { "@id": `${SITE_URL}/#organization` },
          },
        ],
      }} />
      <TopBar />
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <Suspense fallback={<div id="services" aria-busy="true" />}>
          <PublicCatalog limit={9}>
            <ServicesSection />
          </PublicCatalog>
        </Suspense>
        <StatsStrip />
        {/* <PackagesSection /> */}
        <PartnerBanner />
        <FaqSection />
      </main>
      <Footer />
    </div>
  );
}