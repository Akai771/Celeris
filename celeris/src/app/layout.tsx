import type { Metadata } from "next";
import "./index.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/CustomComponents/theme-provider";
import Header from "@/components/CustomComponents/header";
import { SmoothScroll } from "@/components/CustomComponents/smooth-scroll";

export const metadata: Metadata = {
  title: "Celeris - Peer-to-peer File Transfer",
  description: "File Transfer Application",
  keywords: ["file transfer", "peer-to-peer", "P2P", "secure file sharing", "fast file transfer", "Celeris", "data transfer", "file sharing", "encryption", "privacy", "direct transfer"],
  creator: "Rishabh Shetty",
  authors: [
    {
      name: "Rishabh Shetty",
      url: "https://akai-dev-portfolio.vercel.app/"
    }
  ],
  openGraph: {
    title: "Celeris - Peer-to-peer File Transfer",
    description: "File Transfer Application",
    url: "https://celerisapp.com",
    siteName: "Celeris",
    images: [
      {
        url: "https://celerisapp.com/og-image.png",
        width: 1200,
        height: 630,
        alt: "Celeris - Peer-to-peer File Transfer",
      },
    ],
    locale: "en_US",
    type: "website",

},
  twitter: {
    card: "summary_large_image",
    title: "Celeris - Peer-to-peer File Transfer",
    description: "File Transfer Application",
    images: ["https://celerisapp.com/og-image.png"],
  },
};

export default function RootLayout({children}: Readonly<{children: React.ReactNode;}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>Celeris - File Transfer</title>
        <meta name="description" content="Celeris - Peer-to-peer file transfer, plus encrypted cloud uploads that delete themselves." />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" />
        <script src="https://api.nextgendevs.co.in/tracker.min.js" data-key="ngd_3vkqaq2lgzl3jwz0" async defer></script>
      </head>
      <body suppressHydrationWarning>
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
