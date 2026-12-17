import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import Image from "next/image";

export function HeroSection() {
    return (
        <section className="relative overflow-hidden bg-background pt-10 pb-8 md:pt-14 md:pb-12">
            {/* Subtle Top-Left Primary Ambient Glow */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl"
            />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10">
                {/* Left Copy */}
                <div className="lg:col-span-6 space-y-5 z-10">
                    <Badge
                        variant="secondary"
                        className="rounded-md bg-primary/10 text-primary hover:bg-primary/10 font-semibold text-[11px] tracking-wider uppercase px-3 py-1"
                    >
                        BUSINESS COMPLIANCE MADE EASY
                    </Badge>

                    <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.15]">
                        Complete Business Care,{" "}
                        <span className="block text-primary">All Under One Roof.</span>
                    </h1>

                    <p className="text-muted-foreground text-sm sm:text-base max-w-lg leading-relaxed">
                        Manage your GST, TDS, accounting and business compliance with reliable
                        professional support.
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                        <Button
                            nativeButton={false}
                            render={<Link href="/services" />}
                            className="rounded-full px-6 h-10 font-semibold text-sm shadow-xs"
                        >
                            Explore Services
                        </Button>
                        <Button
                            variant="outline"
                            className="rounded-full px-6 h-10 font-semibold text-sm"
                        >
                            Request a Call
                        </Button>
                    </div>
                </div>

                {/* Right Visual / Hero Cutout + Primary Wave Backdrop */}
                <div className="lg:col-span-6 relative flex justify-center lg:justify-end">
                    <div className="relative w-full max-w-[540px] h-[260px] sm:h-[320px] lg:h-[340px] flex items-end justify-center">
                        {/* Soft Curved Primary Backdrop Shape */}
                        <div
                            aria-hidden="true"
                            className="absolute bottom-0 right-0 w-[92%] h-[78%] rounded-tl-[120px] sm:rounded-tl-[160px] rounded-tr-[32px] sm:rounded-tr-[40px] bg-gradient-to-tr from-primary/35 via-primary/25 to-primary/10"
                        />
                        <Image
                            src="/images/hero-consultant.png"
                            alt="Business compliance specialist working on laptop"
                            className="relative z-10 h-[270px] sm:h-[330px] lg:h-[350px] w-auto object-contain object-bottom select-none"
                            width={350}
                            height={310}
                            priority
                        />
                    </div>
                </div>
            </div>
        </section>
    );
}