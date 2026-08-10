import type { Metadata } from "next";
import { ThemeControl } from "../features/theme/theme-control";
import { ThemeProvider } from "../features/theme/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Algorithm Learning Platform",
  description: "V0 foundation demo for semantic algorithm playback.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <header className="app-header">
            <a className="app-header__brand" href="/">Algorithm Learning Platform</a>
          </header>
          {children}
          <ThemeControl />
        </ThemeProvider>
      </body>
    </html>
  );
}
