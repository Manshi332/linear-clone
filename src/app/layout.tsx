import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Linear Clone · Clone Hackathon build",
  description: "A clean-room, keyboard-first issue tracker inspired by Linear. Built for the haX.baby Clone Hackathon. Not affiliated with Linear.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0f1011" },
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
  ],
};

/**
 * Runs before React loads so the saved theme is applied on the very first paint
 * (no white flash for dark-theme users).
 */
const themeScript = `
try {
  var s = JSON.parse(localStorage.getItem("linear-clone:ui") || "{}");
  var t = (s.state && s.state.theme) || "dark";
  document.documentElement.dataset.theme = t;
} catch (e) { document.documentElement.dataset.theme = "dark"; }
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
