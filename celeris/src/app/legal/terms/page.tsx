import type { Metadata } from "next";
import { LegalDoc, type LegalSection } from "@/components/legal/legal-doc";

export const metadata: Metadata = { title: "Terms & Conditions - Celeris", alternates: { canonical: "/legal/terms" } };

const SECTIONS: LegalSection[] = [
    {
      id: "service-description",
      title: "Service Description",
      body: (
        <>
          <p>
            Celeris lets you send files in two ways: direct peer-to-peer (P2P) transfers between
            devices, and optional cloud uploads that are stored temporarily. Key aspects of our service:
          </p>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Facilitation Only:</strong> We act as a connection facilitator through our signaling server</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">P2P Transfers:</strong> Files sent peer-to-peer are never stored on our servers - they transfer directly between users</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">WebRTC Technology:</strong> We use industry-standard WebRTC protocol for secure transfers</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Accounts:</strong> P2P transfers need no account. Cloud uploads require an account, and you are responsible for keeping your password secure</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Cloud Uploads:</strong> Each upload may be up to 2 GB, and your active uploads may total 2 GB. Files are encrypted on your device and deleted permanently when the expiry time you chose (15 minutes to 24 hours) runs out. We keep no backups, so expired or deleted files cannot be recovered</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Shared Links:</strong> Anyone who has the full link to a cloud upload can download it until it expires. Share links only with people you trust</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Reports and Takedowns:</strong> Anyone can report a link. We may disable reported links, remove content, and suspend accounts that break these terms, without notice</span>
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "user-responsibilities",
      title: "User Responsibilities",
      body: (
        <>
          <p>By using Celeris, you agree to:</p>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Lawful Use:</strong> Only transfer files that you have the legal right to share</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Content Responsibility:</strong> Take full responsibility for all files you transfer</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Intellectual Property:</strong> Respect copyright, trademark, and other intellectual property rights</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">No Malicious Content:</strong> Not share viruses, malware, or harmful code</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Recipient Consent:</strong> Ensure recipients consent to receiving files</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Secure Sharing:</strong> Only share transfer links with intended recipients</span>
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "prohibited-activities",
      title: "Prohibited Activities",
      body: (
        <>
          <p>The following activities are strictly prohibited:</p>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Sharing illegal, harmful, threatening, abusive, or offensive content</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Distributing copyrighted material without proper authorization</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Transmitting malware, viruses, or any malicious code</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Attempting to hack, disrupt, or interfere with the service</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Using the service for spam, phishing, or fraudulent activities</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Sharing content that violates privacy rights or contains personal data without consent</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Overloading or attempting to disrupt our infrastructure</span>
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "disclaimer-of-warranties",
      title: "Disclaimer of Warranties",
      body: (
        <>
          <p>
            <strong className="text-foreground">Celeris is provided "AS IS" and "AS AVAILABLE"</strong> without 
            warranties of any kind, either express or implied. We make no guarantees regarding:
          </p>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Service Availability:</strong> Uninterrupted or error-free operation</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Transfer Success:</strong> Successful completion of file transfers</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Data Accuracy:</strong> Accuracy or reliability of transferred data</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Security:</strong> Complete protection against all security threats</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Compatibility:</strong> Operation on all devices or browsers</span>
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "limitation-of-liability",
      title: "Limitation of Liability",
      body: (
        <>
          <p>
            To the maximum extent permitted by law, Celeris and its operators shall not be liable for:
          </p>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Data Loss:</strong> Any loss, corruption, or alteration of transferred files</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Failed Transfers:</strong> Incomplete, interrupted, or unsuccessful file transfers</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">User Content:</strong> Content shared by users of the service</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Third-Party Actions:</strong> Actions of other users or third parties</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Service Interruptions:</strong> Downtime, maintenance, or technical issues</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Security Breaches:</strong> Unauthorized access or data breaches beyond our control</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span><strong className="text-foreground">Consequential Damages:</strong> Indirect, incidental, special, or consequential damages</span>
            </li>
          </ul>
          <p className="pt-4 font-medium text-foreground">
            In no event shall our total liability exceed $100 USD or the amount you paid to use 
            the service (which is currently $0).
          </p>
        </>
      ),
    },
    {
      id: "service-availability",
      title: "Service Availability",
      body: (
        <>
          <p>
            We strive to maintain high availability but make no guarantees:
          </p>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>The service may be temporarily unavailable due to maintenance, updates, or technical issues</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>We reserve the right to modify, suspend, or discontinue the service at any time</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Connection quality depends on your internet connection and device capabilities</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Transfer speeds may vary based on network conditions and peer availability</span>
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "indemnification",
      title: "Indemnification",
      body: (
        <>
          <p>
            You agree to indemnify and hold harmless Celeris, its operators, and affiliates from any 
            claims, damages, losses, or expenses arising from:
          </p>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Your use or misuse of the service</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Files or content you transfer through the service</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Your violation of these Terms and Conditions</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Your violation of any laws or third-party rights</span>
            </li>
          </ul>
        </>
      ),
    },
    {
      id: "termination",
      title: "Termination",
      body: (
        <>
          <p>
            We reserve the right to:
          </p>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Terminate or suspend access to the service for violations of these terms</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Block IP addresses or connections engaged in prohibited activities</span>
            </li>
            <li className="flex items-start gap-3">
              <span aria-hidden className="mt-3 size-1 flex-none rounded-full bg-primary" />
              <span>Take legal action for serious violations</span>
            </li>
          </ul>
          <p className="pt-4">
            You may stop using the service at any time by simply closing your browser or 
            disconnecting from active transfers.
          </p>
        </>
      ),
    },
    {
      id: "governing-law",
      title: "Governing Law",
      body: (
        <>
          <p>
            These Terms and Conditions shall be governed by and construed in accordance with applicable 
            laws. Any disputes arising from these terms or your use of Celeris shall be resolved through 
            binding arbitration or in the courts of appropriate jurisdiction.
          </p>
        </>
      ),
    },
    {
      id: "changes-to-terms",
      title: "Changes to Terms",
      body: (
        <>
          <p>
            We may update these Terms and Conditions from time to time. Changes will be posted on this 
            page with an updated "Last updated" date. Your continued use of Celeris after changes are 
            posted constitutes acceptance of the modified terms.
          </p>
          <p>
            We encourage you to review these terms periodically to stay informed of any updates.
          </p>
        </>
      ),
    },
    {
      id: "severability",
      title: "Severability",
      body: (
        <>
          <p>
            If any provision of these Terms and Conditions is found to be unenforceable or invalid, 
            that provision shall be limited or eliminated to the minimum extent necessary so that these 
            terms shall otherwise remain in full force and effect.
          </p>
        </>
      ),
    },
];

export default function Page() {
  return (
    <LegalDoc
      title="Terms &"
      accent="Conditions"
      updated="November 28, 2026"
      intro={
        <p>
          Welcome to Celeris. By accessing or using our file transfer service, you agree to be bound by these Terms and Conditions. Please read them carefully before using our service. If you do not agree with any part of these terms, you may not use Celeris.
        </p>
      }
      sections={SECTIONS}
      contact={{
        title: 'Questions About These Terms?',
        text: 'If you have any questions about these Terms and Conditions, please contact us.',
        href: "https://github.com/akai771/celeris/issues",
      }}
      footnote="By using Celeris, you acknowledge that you have read, understood, and agree to be bound by these Terms and Conditions."
      other={{ href: "/legal/privacy", label: "Privacy Policy" }}
    />
  );
}
