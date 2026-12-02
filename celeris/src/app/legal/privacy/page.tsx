import type { Metadata } from "next";
import { LegalDoc, type LegalSection } from "@/components/legal/legal-doc";

export const metadata: Metadata = { title: "Privacy Policy - Celeris", alternates: { canonical: "/legal/privacy" } };

const SECTIONS: LegalSection[] = [
    {
      id: "data-we-collect",
      title: "Data We Collect",
      body: (
        <>
          <p>
            Peer-to-peer (P2P) transfers go directly between devices without being stored on our
            servers. Cloud uploads are stored only in encrypted form until they expire. To run the
            service, we process the following:
          </p>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Connection IDs:</strong> Temporary identifiers used to establish P2P connections (automatically deleted after session ends)</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">IP Addresses:</strong> Required for WebRTC connection establishment (not stored permanently)</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Technical Logs:</strong> Basic connection logs for debugging and service improvement (no file content or names)</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Device Information:</strong> Browser type, operating system for compatibility purposes</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Account Details (cloud uploads only):</strong> Your email address and a securely hashed password. P2P transfers need no account.</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Cloud Upload Records:</strong> Number of files, sizes, expiry time and how often a link was opened. File names and types are encrypted, so we cannot read them.</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Abuse Reports:</strong> The reason and details you give when reporting a link, plus a one-way hash of your IP address so repeat reports can be counted without storing the address itself.</span>
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "how-we-use-your-data",
      title: "How We Use Your Data",
      body: (
        <>
          <p>
            Your data is used only to provide and protect the service. Specifically:
          </p>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>To establish WebRTC connections between sender and receiver</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>To provide connection status updates and error reporting</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>To improve service reliability and performance</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>To troubleshoot technical issues</span>
            </li>
          </ul>
          <p className="font-medium text-foreground">
            Important: We never access, view, or analyze the content of your files. Cloud uploads are
            encrypted in your browser, and the decryption key lives only in the part of the link after
            &ldquo;#&rdquo;, which browsers never send to our servers.
          </p>
        </>
      ),
    },
    {
      id: "data-security",
      title: "Data Security",
      body: (
        <>
          <p>
            We implement industry-standard security measures to protect your data:
          </p>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">End-to-End Encryption:</strong> All file transfers use WebRTC's built-in encryption</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Encrypted, Expiring Storage:</strong> P2P files never touch our servers. Cloud uploads are stored only as encrypted data and deleted automatically when your chosen time (15 minutes to 24 hours) runs out, or sooner if you delete them</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Secure Connections:</strong> HTTPS/WSS protocols for signaling server communication</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Temporary Data:</strong> Connection IDs and session data are automatically deleted</span>
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "data-sharing-third-parties",
      title: "Data Sharing & Third Parties",
      body: (
        <>
          <p>
            We do not sell, trade, or rent your personal information to third parties. Limited data 
            may be shared only in these circumstances:
          </p>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Service Providers:</strong> Partners who help operate Celeris: Supabase (accounts and database), Cloudflare (encrypted file storage and bot protection), and our hosting provider. They only receive what they need to provide their service</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Legal Requirements:</strong> When required by law or to protect our legal rights</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Business Transfers:</strong> In the event of a merger or acquisition</span>
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "your-rights",
      title: "Your Rights",
      body: (
        <>
          <p>You have the following rights regarding your data:</p>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Disconnect Anytime:</strong> Close your browser or disconnect to end the session immediately</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Automatic Deletion:</strong> All connection data is deleted when sessions end</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Accounts Are Optional:</strong> P2P transfers need no sign-up. If you create an account for cloud uploads, you can change your password or delete the account and all of its files at any time from the Account page</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Access & Control:</strong> You maintain complete control over what you share</span>
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "international-data-transfers",
      title: "International Data Transfers",
      body: (
        <>
          <p>
            Celeris is accessible globally. When you use our service, your connection data may be 
            processed through our signaling servers. We ensure appropriate safeguards are in place 
            for international data transfers in compliance with applicable laws including GDPR.
          </p>
        </>
      ),
    },
    {
      id: "cookies-tracking",
      title: "Cookies & Tracking",
      body: (
        <>
          <p>
            Celeris uses minimal tracking technologies:
          </p>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Essential Cookies:</strong> Required for basic functionality, such as keeping you signed in for cloud uploads</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Local Storage:</strong> Session data and the links to your cloud uploads, kept only on your device so you can copy them again</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">No Analytics:</strong> We do not use third-party analytics or advertising cookies</span>
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "changes-to-this-policy",
      title: "Changes to This Policy",
      body: (
        <>
          <p>
            We may update this Privacy Policy from time to time. Any changes will be posted on this 
            page with an updated "Last updated" date. We encourage you to review this policy 
            periodically to stay informed about how we protect your data.
          </p>
        </>
      ),
    },
];

export default function Page() {
  return (
    <LegalDoc
      title="Privacy"
      accent="Policy"
      updated="November 28, 2026"
      intro={
        <p>
          At Celeris, we take your privacy seriously. This Privacy Policy explains how we handle your data when you use Celeris. Celeris offers two ways to send files: peer-to-peer transfers, which go directly between devices and are never stored by us, and optional cloud uploads, which are encrypted on your device before upload and deleted automatically after the time you choose. Either way, we cannot read your files.
        </p>
      }
      sections={SECTIONS}
      contact={{
        title: 'Contact Us',
        text: 'If you have any questions about this Privacy Policy or how we handle your data, please reach out to us.',
        href: "https://github.com/akai771/celeris/issues",
      }}
      other={{ href: "/legal/terms", label: "Terms & Conditions" }}
    />
  );
}
