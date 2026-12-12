import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Property portal | VitalsGo",
  description: "A local preview of the VitalsGo accommodation partner portal.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
