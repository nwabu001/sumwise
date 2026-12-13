import type { Metadata, Viewport } from "next";
import "./globals.css";

const site = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "Sumwise: money questions, answered with screens",
  description: "Ask a money question and get a working screen: affordability checks, loan comparisons, bill splits, budgets and more. Built on OpenUI.",
  openGraph: { title: "Sumwise", description: "Money questions, answered with screens you can use.", images: ["/og.png"] },
  twitter: { card: "summary_large_image", title: "Sumwise", description: "Money questions, answered with screens you can use.", images: ["/og.png"] },
};

export const viewport: Viewport = { themeColor: "#0f3d2c", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
