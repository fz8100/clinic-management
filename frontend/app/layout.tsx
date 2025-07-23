import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { SessionTimeout } from "@/components/session-timeout";
import { cn } from "@/lib/utils";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

// Note: Material Symbols Outlined is loaded via CSS @import in globals.css
// due to Next.js Google Fonts loader not supporting Material Symbols

export const metadata: Metadata = {
  title: "Clinic Management System",
  description:
    "Secure healthcare practice management system with HIPAA compliance",
  keywords: ["clinic", "healthcare", "management", "HIPAA", "medical"],
  authors: [{ name: "Clinic Management Team" }],
  robots: "noindex, nofollow", // For security in production
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#06b6d4",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta httpEquiv="X-Content-Type-Options" content="nosniff" />
        <meta httpEquiv="X-Frame-Options" content="DENY" />
        <meta httpEquiv="X-XSS-Protection" content="1; mode=block" />
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@48,400,0,0&display=optional"
          rel="stylesheet"
        />
      </head>
      <body
        className={cn(
          poppins.className,
          "min-h-screen bg-background font-sans antialiased"
        )}
      >
        <Providers>
          <div className="relative flex min-h-screen flex-col">{children}</div>
          <SessionTimeout />
        </Providers>
      </body>
    </html>
  );
}
