import type { Metadata } from "next";
import { Suspense } from "react";
import { DM_Sans, Syne } from "next/font/google";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getActiveCurrency } from "@/lib/currency";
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
  metadataBase: new URL("https://pokeyield.co.uk"),
  title: {
    default: "PokeYield - Pokemon card investment picks",
    template: "%s · PokeYield",
  },
  description:
    "Find the best Pokemon cards to invest in using EN, JP, and Chinese market data. Research only — do your own research.",
  applicationName: "PokeYield",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "32x32" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "PokeYield - Pokemon card investment picks",
    description:
      "Find the best Pokemon cards to invest in using EN, JP, and Chinese market data. Research only — do your own research.",
    url: "https://pokeyield.co.uk",
    siteName: "PokeYield",
    type: "website",
  },
};

async function Header() {
  const currency = await getActiveCurrency();
  return <SiteHeader currency={currency} />;
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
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
