import type { Metadata, Viewport } from "next";
import { Cinzel, Fredoka, Nunito, Orbitron } from "next/font/google";
import { OfflineSupport } from "@/components/OfflineSupport";

const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
});
import "./globals.css";

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#091529",
};

export const metadata: Metadata = {
  title: "Doraemon – Ultimate Character Card Battle",
  description:
    "Play a comic-style multiplayer character card battle game inspired by Doraemon! Challenge AI or 2–6 players locally.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Card Battle",
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${orbitron.variable} ${cinzel.variable} ${fredoka.variable} ${nunito.variable} h-full antialiased`}
    >
      <body className="min-h-full font-body text-[#18181b] bg-transparent selection:bg-[#18181b] selection:text-white">
        <OfflineSupport />
        {children}
      </body>
    </html>
  );
}
