import type { Metadata } from "next";
import { DM_Sans, Space_Grotesk } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const bodyFont = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const displayFont = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const digitalFont = localFont({
  src: "./fonts/DSEG7Classic-Regular.woff2",
  variable: "--font-dseg7",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PRADHVA 5.0 | IIIT KOTTAYAM",
  description: "IIIT Kottayam Annual Sports meet 2027",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${bodyFont.variable} ${displayFont.variable} ${digitalFont.variable}`}>
      <body>{children}</body>
    </html>
  );
}
