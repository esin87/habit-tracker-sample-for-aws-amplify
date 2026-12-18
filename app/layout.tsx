import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Paper Habits",
  description: "A cozy weekly habit planner",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-mono antialiased">{children}</body>
    </html>
  );
}
