import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://aiupdates.example";
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "AI Updates — The signal in artificial intelligence",
    template: "%s | AI Updates"
  },
  description: "A thoughtful daily briefing on AI models, research, tools, robotics, and the people shaping what comes next.",
  applicationName: "AI Updates",
  openGraph: {
    type: "website",
    siteName: "AI Updates",
    title: "AI Updates — The signal in artificial intelligence",
    description: "The latest in artificial intelligence, made clear."
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Updates",
    description: "The latest in artificial intelligence, made clear."
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${spaceGrotesk.variable}`}>
        <SiteHeader />
        <main className="min-h-[65vh]">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
