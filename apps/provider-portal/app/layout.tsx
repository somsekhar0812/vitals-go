import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VitalsGo Hospital Portal",
  description: "Manage appointments, doctors and shared records.",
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
