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
  title: "PokeVestor - Pokemon card investment picks",
  description:
    "Find the best Pokemon cards to invest in using free EN, JP, and Chinese market data. Not financial advice.",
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
