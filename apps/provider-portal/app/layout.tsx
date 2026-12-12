import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VitalsGo Provider Portal · Demo",
  description: "A synthetic preview of the VitalsGo hospital provider portal.",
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
