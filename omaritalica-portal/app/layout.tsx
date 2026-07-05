import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Omaritalica · Portale Progressi",
  description:
    "Il portale di Omaritalica Academy per seguire piani mensili, routine giornaliera e valutazioni.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Sora:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body bg-carta text-inchiostro antialiased">{children}</body>
    </html>
  );
}
