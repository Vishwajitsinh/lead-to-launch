import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lead → Launch",
  description:
    "Local-first AI website agency console: scrape, audit, rank, build, and pitch local businesses.",
};

/**
 * Applies the stored theme before first paint so a dark-mode reload never
 * flashes white.
 */
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("ll-theme");if(t==="dark"||t==="light"){document.documentElement.setAttribute("data-theme",t)}}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full bg-bg text-fg">{children}</body>
    </html>
  );
}
