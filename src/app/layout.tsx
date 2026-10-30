import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { ThemeToggle } from "@/features/theme/components/theme-toggle";
import { ThemeProvider } from "@/features/theme/theme-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Quiz RPL 2026 | Ruang Ujian RPL",
  description: "Portal ujian online Ruang Ujian RPL.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <ThemeToggle />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
