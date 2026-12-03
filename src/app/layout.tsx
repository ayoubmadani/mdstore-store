import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { getLocale } from "next-intl/server";
import "./globals.css";
import SetCustomerId from "@/components/setCustomerId";
import NoWheelNumberInputs from '@/components/NoWheelNumberInputs';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MdStore",
};

// Without this, mobile browsers assume a ~980px desktop layout and scale
// the whole page down to fit the screen — every fixed-px size (fonts,
// padding, icons) then renders visually oversized relative to the real
// device width instead of the page actually laying out at 100% of it.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <SetCustomerId />
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <NoWheelNumberInputs />
        {children}
      </body>
    </html>
  );
}