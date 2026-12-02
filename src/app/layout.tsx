import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { CareerOSProvider } from "@/hooks/useCareerOS";
import { AppShell } from "@/components/layout/AppShell";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0B0E0B" },
    { media: "(prefers-color-scheme: light)", color: "#F7F6F2" },
  ],
};

const siteOrigin =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : undefined);

export const metadata: Metadata = {
  ...(siteOrigin ? { metadataBase: new URL(siteOrigin) } : {}),
  title: "CareerOS AI — From Career Confusion to Career Clarity",
  description:
    "Discover your strengths, analyse skill gaps, build a personalised career roadmap, develop projects and prepare for opportunities with CareerOS AI.",
  icons: {
    icon: "/careeros-icon.jpg",
    shortcut: "/careeros-icon.jpg",
    apple: "/careeros-icon.jpg",
  },
  openGraph: {
    title: "CareerOS AI — From Career Confusion to Career Clarity",
    description:
      "Discover your strengths, analyse skill gaps, build a personalised career roadmap, develop projects and prepare for opportunities with CareerOS AI.",
    type: "website",
    images: [
      {
        url: "/careeros-icon.jpg",
        width: 1024,
        height: 1024,
        alt: "CareerOS AI brand mark",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "CareerOS AI — From Career Confusion to Career Clarity",
    description:
      "Stop guessing your future. Start building it with one connected AI career workspace.",
    images: ["/careeros-icon.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning className="careeros-bg font-sans antialiased">
        <ThemeProvider>
          <CareerOSProvider>
            <AppShell>{children}</AppShell>
          </CareerOSProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
