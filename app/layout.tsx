import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CookieBanner } from "@/components/CookieBanner";
import { ScrollProgressBar } from "@/components/MotionPrimitives";

export const metadata: Metadata = {
  title: "VeriLedger — Contract Rate & Settlement Reconciliation Engine",
  description:
    "Audit carrier invoices, supplier line items, and merchant settlement payouts against contracted rate rules with encrypted vault storage and dispute exports.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col antialiased selection:bg-[#b94e24]/15 selection:text-[#111315]">
        <ScrollProgressBar />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        <CookieBanner />
      </body>
    </html>
  );
}
