import type { Metadata } from "next";

const description = "Receive files directly from another device with a link, code or QR scan. Encrypted peer-to-peer, no account needed.";

export const metadata: Metadata = {
  title: "Receive Files Peer-to-peer - Celeris",
  description,
  alternates: { canonical: "/share/receive" },
  openGraph: { title: "Receive Files Peer-to-peer - Celeris", description, url: "/share/receive" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
