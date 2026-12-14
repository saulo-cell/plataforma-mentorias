import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Mentoria · Saulo Boccanera", template: "%s · Saulo Boccanera" },
  description: "Plataforma de mentorias de Saulo Boccanera — Performance Consciente.",
  icons: { icon: "/marca/emblema-dourado.png" },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
