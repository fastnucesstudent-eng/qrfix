import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import DbFallbackBanner from "@/components/DbFallbackBanner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Subhan Fix - Premium Appliance Repair SaaS Portal",
  description: "An advanced, QR-code powered tracking system for companies, mechanics, and customers to streamline appliance maintenance history.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans min-h-full bg-neutral-950 text-neutral-100 flex flex-col antialiased selection:bg-amber-500 selection:text-neutral-900`}>
        <DbFallbackBanner />
        <main className="flex-1 flex flex-col">{children}</main>
      </body>
    </html>
  );
}

