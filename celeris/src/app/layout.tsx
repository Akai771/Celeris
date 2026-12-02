import type { Metadata, Viewport } from "next";
import "./index.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/CustomComponents/theme-provider";
import Header from "@/components/CustomComponents/header";
import { SmoothScroll } from "@/components/CustomComponents/smooth-scroll";

const SITE_URL = "https://celerisapp.com";
const TITLE = "Celeris - Free Peer-to-peer File Transfer, No Size Limit";
const DESCRIPTION = "Send files directly between devices with no size limit, no sign-up and nothing stored on a server. Or share encrypted cloud links that delete themselves on a timer.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "Celeris",
  keywords: ["file transfer", "peer-to-peer", "P2P", "secure file sharing", "fast file transfer", "Celeris", "send large files", "WebRTC", "file sharing", "encryption", "privacy", "direct transfer", "self-destructing links"],
  creator: "Rishabh Shetty",
  authors: [{ name: "Rishabh Shetty", url: "https://akai-dev-portfolio.vercel.app/" }],
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "/",
    siteName: "Celeris",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "Celeris - Peer-to-peer File Transfer" }],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/og-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0C0A09" },
    { media: "(prefers-color-scheme: light)", color: "#FB923C" },
  ],
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Celeris",
  url: SITE_URL,
  description: DESCRIPTION,
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "Any (web browser)",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  author: { "@type": "Person", name: "Rishabh Shetty" },
};

export default function RootLayout({children}: Readonly<{children: React.ReactNode;}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" />
        <script src="https://api.nextgendevs.co.in/tracker.min.js" data-key="ngd_3vkqaq2lgzl3jwz0" async defer></script>
      </head>
      <body suppressHydrationWarning>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          <SmoothScroll />
          <Header />
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
