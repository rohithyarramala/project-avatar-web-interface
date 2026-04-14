import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});


export const metadata: Metadata = {
  title: "AVATAR — Realtime AI Assistant",
  description: "Experience ultra-low latency chat and voice interaction powered by local LLMs. Built for live demos and next-gen AI product showcases.",
  keywords: ["AI Assistant", "Real-time AI", "Local LLM", "Voice AI", "AVATAR AI", "Low Latency Chat"],
  authors: [{ name: "Rohith Yarramala", url: "https://yourportfolio.com" }],
  creator: "Renitiate Technologies",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://avatar.renitiate.com", // Replace with your actual domain
    title: "AVATAR — Realtime AI Assistant",
    description: "Ultra-low latency voice and chat powered by local LLMs.",
    siteName: "AVATAR AI",
    images: [
      {
        url: "/og-image.png", // Ensure you have an image at public/og-image.png
        width: 1200,
        height: 630,
        alt: "AVATAR AI Interface Preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AVATAR — Realtime AI Assistant",
    description: "Built for live demos and next-gen assistants.",
    creator: "@yourusername", // Your Twitter handle
    images: ["/og-image.png"],
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/shortcut-icon.png",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
