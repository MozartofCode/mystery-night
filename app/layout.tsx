import type { Metadata, Viewport } from "next";
import { Newsreader, Schibsted_Grotesk } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const serif = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
});

const sans = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "Mystery Night: a murder mystery for your table", template: "%s | Mystery Night" },
  description:
    "A free murder mystery game for one to eight players. Share a link, question the suspects, and name the killer. No sign-up, no download.",
  openGraph: {
    title: "Mystery Night",
    description: "You are invited to a murder. Free, in your browser, for one to eight players.",
    type: "website",
    siteName: "Mystery Night",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#14382d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        {children}
        {process.env.NEXT_PUBLIC_ON_VERCEL === "1" && <Analytics />}
      </body>
    </html>
  );
}
