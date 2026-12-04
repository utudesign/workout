import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const metadata: Metadata = {
  title: "gum-app",
  description: "My personal trainer",
  applicationName: "gum-app",
  appleWebApp: { capable: true, title: "gum-app", statusBarStyle: "black-translucent" },
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#121317",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      appearance={{
        variables: { colorPrimary: "#b6e34a", colorBackground: "#1c1d22", colorForeground: "#ffffff", colorInput: "#121317", colorInputForeground: "#ffffff", colorPrimaryForeground: "#121317", fontSize: "16px" },
      }}
    >
      <html lang="en" className="dark">
        <body className="min-h-dvh bg-background font-sans antialiased">{children}</body>
      </html>
    </ClerkProvider>
  );
}
