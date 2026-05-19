import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GidaAI | AI-Powered Healthcare",
  description: "GidaAI: AI-Powered Healthcare, Secured by Azure",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body
        className="min-h-full flex flex-col"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
