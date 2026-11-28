import type { Metadata } from "next";
import { DownloadClient } from "./download-client";

export const metadata: Metadata = {
  title: "Download - Celeris",
  // Share links are private; keep them out of search results.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function DownloadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DownloadClient id={id} />;
}
