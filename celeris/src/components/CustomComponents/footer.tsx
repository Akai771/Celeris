import Link from "next/link";
import { Mail } from "lucide-react";
import { FaGithub as Github, FaLinkedin as Linkedin } from "react-icons/fa";

const COLUMNS = [
  {
    title: "Share",
    links: [
      { name: "Send files", href: "/share/transfer" },
      { name: "Receive files", href: "/share/receive" },
      { name: "Cloud upload", href: "/cloud" },
      { name: "Your account", href: "/account" },
    ],
  },
  {
    title: "Project",
    links: [
      { name: "GitHub", href: "https://github.com/akai771/celeris", external: true },
      { name: "Report an issue", href: "https://github.com/akai771/celeris/issues", external: true },
    ],
  },
  {
    title: "Legal",
    links: [
      { name: "Privacy", href: "/legal/privacy" },
      { name: "Terms", href: "/legal/terms" },
    ],
  },
];

const SOCIAL = [
  { label: "GitHub", href: "https://github.com/akai771", Icon: Github },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/rishabh-shetty18/", Icon: Linkedin },
  { label: "Email", href: "mailto:rishabh.shetty123@gmail.com", Icon: Mail },
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-border">
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 pt-16 sm:px-6 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <Link href="/" className="flex items-center gap-2" aria-label="Celeris home">
            {/* Both logos are rendered; CSS shows the one for the current theme */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo_Light.svg" alt="" className="size-7 object-contain dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo_Dark.svg" alt="" className="hidden size-7 object-contain dark:block" />
            <span className="text-lg font-semibold tracking-tight">Celeris</span>
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Direct peer-to-peer transfers, and encrypted cloud links that delete themselves.
          </p>
          <div className="mt-6 flex gap-2">
            {SOCIAL.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target={href.startsWith("http") ? "_blank" : undefined}
                rel="noopener noreferrer"
                aria-label={label}
                className="flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
              >
                <Icon className="size-4" />
              </a>
            ))}
          </div>
        </div>

        {COLUMNS.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <p className="text-sm font-medium">{title}</p>
            <ul className="mt-4 space-y-3">
              {links.map((l) => (
                <li key={l.name}>
                  <Link
                    href={l.href}
                    {...("external" in l ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {l.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="mx-auto mt-16 flex w-full max-w-6xl flex-col gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>© {new Date().getFullYear()} Celeris</p>
        <p>
          Built by{" "}
          <a href="https://github.com/akai771" target="_blank" rel="noopener noreferrer" className="text-foreground transition-colors hover:text-primary">
            Akai771
          </a>
        </p>
      </div>

      {/* The wordmark, set huge and sunk into the page's foot */}
      <div aria-hidden className="pointer-events-none mt-6 select-none overflow-hidden">
        <p className="footer-mark -mb-[0.24em] text-center text-[22vw] font-semibold leading-none tracking-tighter lg:text-[17rem]">
          Celeris
        </p>
      </div>
    </footer>
  );
}
