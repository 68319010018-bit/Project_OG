import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ค้นหาสิ่งประดิษฐ์ อาคาร 107 ปี | วิทยาลัยเทคนิคนครศรีธรรมราช",
  description:
    "ระบบจัดหาสิ่งประดิษฐ์และแผนผังนำทาง 84 บูธ 7 ประเภท อาคาร 107 ปี วิทยาลัยเทคนิคนครศรีธรรมราช",
  manifest: "/manifest.json",
  icons: {
    icon: "/college-logo.jpg",
    shortcut: "/college-logo.jpg",
    apple: "/college-logo.jpg",
  },
};

export const viewport: Viewport = {
  themeColor: "#8c2312",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-cream-100 text-stone-900 dark:bg-[#151311] dark:text-stone-100 transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
