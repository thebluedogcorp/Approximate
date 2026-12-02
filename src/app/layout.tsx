import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Approximate - AI-native image editor",
  description:
    "Generate images in any size, then refine any region with a prompt. Photoshop-style layers meets generative AI - built for brand identity work.",
  keywords: [
    "Approximate",
    "AI image editor",
    "generative AI",
    "brand identity",
    "logo maker",
    "inpainting",
    "design tool",
  ],
  authors: [{ name: "Approximate Contributors" }],
  openGraph: {
    title: "Approximate - AI-native image editor",
    description:
      "Generate images in any size, then refine any region with a prompt.",
    siteName: "Approximate",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster position="bottom-right" theme="dark" />
      </body>
    </html>
  );
}
