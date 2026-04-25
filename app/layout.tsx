import type { Metadata, Viewport } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "Supscripe",
  description: "Discord subscription approval and role access"
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#11163f"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
