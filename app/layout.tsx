import type { Metadata } from "next";
import "./globals.css";
import { cn } from "@/lib/utils";
import { preload } from "react-dom";
import { FONT_PRELOADS, georgia, holiday } from "@/lib/fonts";
import { SiteChrome } from "@/components/SiteChrome";
import { Toaster } from "@/components/ui/sonner";
import { WishlistProvider } from "@/lib/wishlist-context";
import { CartProvider } from "@/lib/cart-context";
import { AnalyticsBeacon } from "@/components/analytics/AnalyticsBeacon";
import { SessionRecorder } from "@/components/analytics/SessionRecorder";
import { RevealObserver } from "@/components/RevealObserver";
import { SmoothMotion } from "@/components/SmoothMotion";
import { SiteContentProvider } from "@/lib/site-content-context";
import { getSiteContent } from "@/lib/server/dal/site-content";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://suosindia.com"),
  title: "Stylish & Trendy Jeans for Men, Made in India | SUOS",
  description:
    "SUOS makes stylish jeans for men in India. Shop straight, bootcut, cargo and regular fits in 28 fresh washes, sizes 28 to 36, with easy exchanges.",
  applicationName: "SUOS",
  authors: [{ name: "SUOS" }],
  creator: "SUOS",
  publisher: "SUOS",
  icons: {
    icon: "/logo.svg",
    shortcut: "/logo.svg",
    apple: "/logo.svg",
  },
  openGraph: {
    title: "Stylish & Trendy Jeans for Men, Made in India | SUOS",
    description:
      "SUOS makes stylish jeans for men in India. Shop straight, bootcut, cargo and regular fits in 28 fresh washes, sizes 28 to 36, with easy exchanges.",
    url: "https://suosindia.com",
    siteName: "SUOS",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "SUOS — Premium Denim Jeans for Men, Made in India",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Stylish & Trendy Jeans for Men, Made in India | SUOS",
    description:
      "SUOS makes stylish jeans for men in India. Shop straight, bootcut, cargo and regular fits in 28 fresh washes, sizes 28 to 36, with easy exchanges.",
  },
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteContent = await getSiteContent();
  for (const href of FONT_PRELOADS) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }

  return (
    <html
      lang="en-IN"
      className={cn(
        "h-full",
        "antialiased",
        georgia.variable,
        holiday.variable,
        "font-sans"
      )}
    >
      {/* Browser extensions (e.g. ColorZilla's cz-shortcut-listen) add attributes to
          <body> before React loads; ignore those attribute mismatches on this tag only. */}
      <body className="min-h-full flex flex-col bg-white text-black" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Organization",
                  "@id": "https://suosindia.com/#organization",
                  name: "SUOS",
                  url: "https://suosindia.com",
                  logo: "https://suosindia.com/logo.svg",
                  sameAs: [
                    "https://www.instagram.com/suos_india/",
                    "https://www.youtube.com/@suosindia",
                  ],
                  contactPoint: {
                    "@type": "ContactPoint",
                    email: "support@suosindia.in",
                    contactType: "customer service",
                  },
                  areaServed: "IN",
                  availableLanguage: ["en", "hi"],
                },
                {
                  "@type": "WebSite",
                  "@id": "https://suosindia.com/#website",
                  name: "SUOS",
                  url: "https://suosindia.com",
                  publisher: { "@id": "https://suosindia.com/#organization" },
                  potentialAction: {
                    "@type": "SearchAction",
                    target: "https://suosindia.com/search?q={search_term_string}",
                    "query-input": "required name=search_term_string",
                  },
                },
              ],
            }),
          }}
        />
        <Toaster position="bottom-right" />
        <AnalyticsBeacon />
        <RevealObserver />
        <SmoothMotion />
        <SessionRecorder />
        <div className="relative flex flex-1 flex-col overflow-x-clip">
          <SiteContentProvider content={siteContent}>
          <CartProvider>
          <WishlistProvider>
            <SiteChrome>{children}</SiteChrome>
          </WishlistProvider>
          </CartProvider>
          </SiteContentProvider>
        </div>
      </body>
    </html>
  );
}
