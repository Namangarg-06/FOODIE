import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BiteRoute Admin Console",
  description: "Operations, approvals, finance & platform control for BiteRoute.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
