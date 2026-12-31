import type { Metadata, Viewport } from "next";
import { Playfair_Display, Great_Vibes, Manrope } from "next/font/google";
import { UNIVERSE_CONFIG } from "@/config/universe.config";
import "./globals.css";

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
  display: "swap",
});

const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-great-vibes",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: UNIVERSE_CONFIG.meta.siteTitle,
  description: UNIVERSE_CONFIG.meta.description,
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: UNIVERSE_CONFIG.meta.siteTitle,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: UNIVERSE_CONFIG.theme.colors.midnightPlum,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${playfairDisplay.variable} ${greatVibes.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="min-h-dvh w-full overflow-x-hidden bg-[#261327] text-[#FFF8FB] font-sans selection:bg-[#FF699E]/30 selection:text-[#FFF8FB]">
        {children}
      </body>
    </html>
  );
}
