import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { AppControls } from "@/features/theme/components/app-controls";
import { ThemeProvider } from "@/features/theme/theme-provider";
import { ModalProvider } from "@/features/modal/components/modal-provider";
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
    <html lang="id" className={`${geistSans.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('ruang-ujian-theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t)}}catch(e){}})();(function(){try{var c=localStorage.getItem('admin-sidebar-collapsed');if(c==='true'){document.documentElement.classList.add('admin-sidebar-collapsed-init')}}catch(e){}})()`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <ModalProvider>
            <AppControls />
            {children}
          </ModalProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
