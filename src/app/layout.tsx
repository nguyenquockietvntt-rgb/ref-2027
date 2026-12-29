import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Inter, Manrope } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Diễn đàn Kinh tế Kỷ lục 2027 | Điểm hẹn vươn mình trong kỷ nguyên số",
    template: "%s | Diễn đàn Kinh tế Kỷ lục 2027",
  },
  description:
    "Khám phá Diễn đàn Kinh tế Kỷ lục 2027, không gian kết nối tri thức, đổi mới sáng tạo, chuyển đổi số và chuyển đổi xanh hướng đến phát triển bền vững chủ động.",
  keywords: [
    "Diễn đàn Kinh tế Kỷ lục 2027",
    "Record Economic Forum 2027",
    "Chuyển đổi kép",
    "Chuyển đổi số",
    "Chuyển đổi xanh",
    "Phát triển bền vững chủ động",
    "Viện Kỷ lục Việt Nam",
    "VietMaster",
  ],
  openGraph: {
    type: "website",
    locale: "vi_VN",
    alternateLocale: ["en_US"],
    url: siteUrl,
    siteName: "Diễn đàn Kinh tế Kỷ lục 2027",
    title: "Diễn đàn Kinh tế Kỷ lục 2027 | Điểm hẹn vươn mình trong kỷ nguyên số",
    description:
      "Chương trình chuyển đổi kép: Sáng tạo và sống bằng sáng tạo. 06 hợp phần, 10 phiên chuyên đề, 06 tham luận doanh nghiệp và 02 tọa đàm chuyên sâu.",
    images: [
      {
        url: "/images/hero-dual-transformation.webp",
        width: 1344,
        height: 756,
        alt: "Diễn đàn Kinh tế Kỷ lục 2027 — Điểm hẹn vươn mình trong kỷ nguyên số",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Diễn đàn Kinh tế Kỷ lục 2027 | Điểm hẹn vươn mình trong kỷ nguyên số",
    description:
      "Chương trình chuyển đổi kép: Sáng tạo và sống bằng sáng tạo — TP. Hồ Chí Minh, 10/01/2027.",
    images: ["/images/hero-dual-transformation.webp"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#002B63",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} ${inter.variable} ${manrope.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-white text-[#0A203D] antialiased selection:bg-[#0077CE]/15 selection:text-[#002B63]">
        {children}
        {gaId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}');`}
            </Script>
          </>
        ) : null}
      </body>
    </html>
  );
}
