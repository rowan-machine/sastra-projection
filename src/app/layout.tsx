import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Śāstra Study Projections",
  description: "Adaptive projection dashboard for Śāstra study progress",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "Śāstra Projections",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#1e293b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
      </head>
      <body className="bg-stone-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
