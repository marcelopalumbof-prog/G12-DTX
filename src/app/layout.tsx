import type { Metadata, Viewport } from "next";
import { Lora, Manrope } from "next/font/google";
import "./globals.css";
import { ServiceWorker } from "@/components/service-worker";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
});

const themeScript = `
(() => {
  try {
    const preference = localStorage.getItem("geracoes-tema") || "sistema";
    const dark = preference === "escuro" || (preference === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
  } catch {}
})();
`;

export const metadata: Metadata = {
  title: { default: "Gerações", template: "%s · Gerações" },
  description: "Gestão de gerações, células e discípulos no modelo G12.",
  applicationName: "Gerações",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Gerações" },
  icons: { icon: [{ url: "/icons/icon.svg", type: "image/svg+xml", sizes: "any" }] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f8f5" },
    { media: "(prefers-color-scheme: dark)", color: "#050605" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${manrope.variable} ${lora.variable}`}>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
