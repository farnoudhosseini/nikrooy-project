import type { Metadata, Viewport } from "next";
import "@fontsource-variable/vazirmatn";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "نیک‌روی | سامانه یکپارچه آموزش",
    template: "%s | نیک‌روی",
  },
  description: "پنل یکپارچه مدیریت آموزش نیک‌روی",
};

export const viewport: Viewport = {
  themeColor: "#055aff",
};

// farnoudhosseini */ Persian-first document: RTL direction and locale set at the root.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
