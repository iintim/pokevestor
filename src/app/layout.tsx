import type { Metadata } from "next";
import { Suspense } from "react";
import { DM_Sans, Syne } from "next/font/google";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getActiveCurrency } from "@/lib/currency";
import { kickRefreshIfStale } from "@/lib/data/refresh-scheduler";
import "./globals.css";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "PokeVestor - Pokemon card investment picks",
    template: "%s · PokeVestor",
  },
  description:
    "Find the best Pokemon cards to invest in using EN, JP, and Chinese market data. Research only.",
  applicationName: "PokeVestor",
  icons: {
    icon: [
      { url: "/icon-48.png?v=pv1", type: "image/png", sizes: "48x48" },
      { url: "/icon.png?v=pv1", type: "image/png", sizes: "32x32" },
      { url: "/favicon.ico?v=pv1", sizes: "any" },
      { url: "/icon-192.png?v=pv1", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png?v=pv1", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png?v=pv1", sizes: "180x180", type: "image/png" }],
    shortcut: [{ url: "/favicon.ico?v=pv1" }],
  },
  openGraph: {
    title: "PokeVestor - Pokemon card investment picks",
    description:
      "Find the best Pokemon cards to invest in using EN, JP, and Chinese market data. Research only.",
    siteName: "PokeVestor",
    type: "website",
    images: [{ url: "/icon-512.png?v=pv1", width: 512, height: 512, alt: "PokeVestor" }],
  },
};

async function Header() {
  const currency = await getActiveCurrency();
  return <SiteHeader currency={currency} />;
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  void kickRefreshIfStale();
  return (
    <html lang="en" className={`${syne.variable} ${dmSans.variable} h-full antialiased`}>
      <body className="site-shell">
        <Suspense fallback={<SiteHeader currency="USD" />}>
          <Header />
        </Suspense>
        <main className="page">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
