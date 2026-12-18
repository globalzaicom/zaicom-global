import { TopBar } from "@/components/landing/top-bar";
import { Navbar } from "@/components/landing/navbar";
import { HeroSection } from "@/components/landing/hero-section";
import { ServicesSection } from "@/components/landing/services-section";
import { StatsStrip } from "@/components/landing/stats-strip";
// import { PackagesSection } from "@/components/landing/packages-section";
import { PartnerBanner } from "@/components/landing/partner-banner";
import { FaqSection } from "@/components/landing/faq-section";
import { Footer } from "@/components/landing/footer";
import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
};

export default function Page() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 selection:bg-[#7364e8] selection:text-white">
      <TopBar />
      <Navbar />
      <main className="flex-1">
        <HeroSection />
        <ServicesSection />
        <StatsStrip />
        {/* <PackagesSection /> */}
        <PartnerBanner />
        <FaqSection />
      </main>
      <Footer />
    </div>
  );
}