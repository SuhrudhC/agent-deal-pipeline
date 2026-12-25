import type { Metadata, Viewport } from "next";
import { Host_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const grotesk = Host_Grotesk({ subsets: ["latin"], variable: "--font-text" });

export const metadata: Metadata = {
  title: { default: "Slipmat, a deal tracker that tells you who to call", template: "%s, Slipmat" },
  description: "Counts the days since anyone spoke to each seller, and tells the agent who to call before the deal slips away.",
  // iOS would turn numbers into links and break hydration.
  formatDetection: { telephone: false, date: false, address: false, email: false },
};

export const viewport: Viewport = { themeColor: "#04110c" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={grotesk.variable}>
      <body>{children}</body>
    </html>
  );
}
