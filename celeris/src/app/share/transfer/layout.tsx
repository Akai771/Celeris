import type { Metadata } from "next";

const description = "Send files of any size straight from your device to another over an encrypted peer-to-peer connection. No sign-up, no upload, nothing stored on a server.";

export const metadata: Metadata = {
  title: "Send Files Peer-to-peer - Celeris",
  description,
  alternates: { canonical: "/share/transfer" },
  openGraph: { title: "Send Files Peer-to-peer - Celeris", description, url: "/share/transfer" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
