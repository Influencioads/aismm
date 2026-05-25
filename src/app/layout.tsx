import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Influencio AI SMM Tool",
  description: "Internal AI social media management tool for agency teams.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
