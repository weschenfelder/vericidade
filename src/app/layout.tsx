import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const metadata: Metadata = {
  title: "Vericidade — MVP acadêmico de zeladoria urbana",
  description:
    "Protótipo funcional (MVP) do Vericidade, trabalho da disciplina Prática Profissional e Inserção Comunitária II. Dados fictícios.",
  manifest: `${base}/manifest.webmanifest`,
  icons: { icon: `${base}/icone.svg`, apple: `${base}/icone-180.png` },
  appleWebApp: { capable: true, title: "Vericidade", statusBarStyle: "default" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#1e4fa3",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
