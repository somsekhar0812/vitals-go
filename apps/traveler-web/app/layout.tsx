import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VitalsGo — care, wherever life takes you",
  description: "Your healthcare journey, thoughtfully in one place.",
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
