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
    default: "PokeYield - Pokemon card prices",
    template: "%s · PokeYield",
  },
  description: "Look up Pokemon card prices and see predicted investment picks. Not financial advice.",
  applicationName: "PokeYield",
  icons: {
    // Stable URLs so Google can keep one favicon address. Query hashes are not used.
    icon: [
      { url: "https://pokeyield.co.uk/favicon.ico", sizes: "any" },
      { url: "https://pokeyield.co.uk/icon-48.png", type: "image/png", sizes: "48x48" },
      { url: "https://pokeyield.co.uk/icon.png", type: "image/png", sizes: "32x32" },
      { url: "https://pokeyield.co.uk/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "https://pokeyield.co.uk/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "https://pokeyield.co.uk/apple-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: [{ url: "https://pokeyield.co.uk/favicon.ico" }],
  },
  openGraph: {
    title: "PokeYield - Pokemon card prices",
    description: "Look up Pokemon card prices and see predicted investment picks. Not financial advice.",
    url: "https://pokeyield.co.uk",
    siteName: "PokeYield",
    type: "website",
    images: [{ url: "https://pokeyield.co.uk/icon-512.png", width: 512, height: 512, alt: "PokeYield" }],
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
        <Suspense
          fallback={
            <footer className="site-footer">
              <div className="site-footer__inner">
                <p>PokeYield · Not financial advice</p>
              </div>
            </footer>
          }
        >
          <SiteFooter />
        </Suspense>
      </body>
    </html>
  );
}
