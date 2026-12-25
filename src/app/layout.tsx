import type { Metadata, Viewport } from "next";
import { DM_Mono, Schibsted_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const grotesk = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-text" });
const mono = DM_Mono({ subsets: ["latin"], weight: "500", variable: "--font-number" });

export const metadata: Metadata = {
  title: { default: "Slipmat", template: "%s, Slipmat" },
  description: "A deal pipeline where silence moves the deal toward the edge.",
  // iOS would turn numbers into links and break hydration.
  formatDetection: { telephone: false, date: false, address: false, email: false },
};

export const viewport: Viewport = { themeColor: "#1f5a41" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${grotesk.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
