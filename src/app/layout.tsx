import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { Footer, Header } from "@/components/Chrome";
import { ConvexClientProvider } from "@/components/ConvexClientProvider";
import { MotionProvider, PointerFX } from "@/components/fx/motion";
import { site } from "@/config/site";
import "./globals.css";

const sans = Inter({ variable: "--font-sans", subsets: ["latin"], display: "swap" });
const mono = Geist_Mono({ variable: "--font-mono", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.eventName, template: `%s · ${site.eventName}` },
  description: site.tagline,
  openGraph: { title: site.eventName, siteName: site.eventName, description: site.tagline, type: "website" },
  twitter: { card: "summary_large_image", title: site.eventName, description: site.tagline },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className={`${sans.variable} ${mono.variable}`}>
        <ConvexClientProvider>
          <MotionProvider>
            <PointerFX />
            <Header />
            <main>{children}</main>
            <Footer />
          </MotionProvider>
        </ConvexClientProvider>
      </body>
    </html>
  );
}
