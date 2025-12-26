import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "n8n Video Bot",
  description: "Chatbot UI that orchestrates video-grabbing n8n workflows."
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
