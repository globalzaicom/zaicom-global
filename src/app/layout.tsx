import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { TRPCReactProvider } from "@/trpc/client";
import { ReactNode } from "react";
import { AuthProviders } from "@/components/providers/auth-provider";

import { ThemeProvider } from "next-themes";
import { UploadConfig } from "@/components/upload-config";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { FormProvider } from "@/components/providers/form-provider";
import { RazorpayProvider } from "@/components/providers/razorpay-provider";
import { SITE_URL } from "@/lib/site";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteName = "Zaicom Global";

const siteTitle =
  "GST Registration, ITR Filing & Company Registration | Zaicom Global";

const siteDescription =
  "Get expert assistance with GST registration, ITR filing, company registration, bookkeeping and business compliance across India. Request a quote online.";

const ogImage = "/images/og-default.png";

const ogImageAlt =
  "Zaicom Global - Business Registration, Taxation and Compliance Services";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),

  // Basic metadata
  title: {
    default: siteTitle,
    template: `%s | ${siteName}`,
  },

  description: siteDescription,

  applicationName: siteName,
  creator: siteName,
  publisher: siteName,
  category: "Business Services",

  // Search engine indexing
  robots: {
    index: true,
    follow: true,

    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  // Website icons
  icons: {
    icon: [
      {
        url: "/zaicom-logo.svg",
        type: "image/svg+xml",
        sizes: "any",
      },
    ],

    apple: [
      {
        url: "/images/apple-touch-icon.png",
        type: "image/png",
        sizes: "180x180",
      },
    ],
  },

  // Facebook, WhatsApp and LinkedIn
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName,
    url: "/",
    title: siteTitle,
    description: siteDescription,

    images: [
      {
        url: ogImage,
        type: "image/png",
        width: 1734,
        height: 907,
        alt: ogImageAlt,
      },
    ],
  },

  // X (Twitter)
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,

    images: [
      {
        url: ogImage,
        alt: ogImageAlt,
      },
    ],
  },

  
  // Prevent automatic contact detection
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full",
        "antialiased",
        geistSans.variable,
        geistMono.variable,
        "font-sans",
        inter.variable
      )}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <TRPCReactProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <AuthProviders>
              <UploadConfig>
                <TooltipProvider>
                  <RazorpayProvider>{children}</RazorpayProvider>
                </TooltipProvider>
              </UploadConfig>
              <Toaster />
              <FormProvider />
            </AuthProviders>
          </ThemeProvider>
        </TRPCReactProvider>
      </body>
    </html>
  );
}