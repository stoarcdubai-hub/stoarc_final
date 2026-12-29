import Link from "next/link";
import { site } from "@/content/site";

/** Social icons — matched by the label in site.social */
function SocialIcon({ label }: { label: string }) {
  const name = label.toLowerCase();

  if (name.includes("instagram")) {
    return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
      </svg>
    );
  }

  if (name.includes("linkedin")) {
    return (
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden="true">
        <circle cx="5" cy="5.5" r="2.25" />
        <rect x="3" y="9.5" width="4" height="11" rx="0.5" />
        <path d="M9.5 9.5h3.8v1.6h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1v5.35h-4v-4.75c0-1.13-.02-2.6-1.58-2.6-1.59 0-1.83 1.24-1.83 2.52v4.83h-4z" />
      </svg>
    );
  }

  return null;
}

/** Section 5: footer. Simple brown panel: contact, links and address. */
export default function Footer() {
  const tel = site.phone.replace(/[^\d+]/g, "");
  const link = "text-sand/85 underline-offset-4 transition-colors hover:text-gold hover:underline";
  const heading = "mb-4 text-base font-medium text-gold";

  return (
    <footer className="bg-ink text-sand">
      <div className="bg-[linear-gradient(to_bottom,#452520_0%,#351b17_55%,#271210_100%)]">
        <div id="contact" className="mx-auto max-w-[1440px] scroll-mt-20 px-6 pb-8 pt-16 md:px-10 md:pt-24">
          <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.9fr_0.8fr_1.2fr_1fr] lg:gap-10">
            {/* Invitation, main contact link and social links */}
            <div className="sm:col-span-2 lg:col-span-1">
              <h2 className="font-display max-w-[14ch] text-4xl leading-tight md:text-5xl">
                Let’s build something that lasts.
              </h2>
              {/* Email when there is one, otherwise the phone number */}
              <a
                href={site.email ? `mailto:${site.email}` : `tel:${tel}`}
                className="mt-6 inline-flex min-h-12 items-center rounded-full bg-gold px-7 text-base font-medium text-ink transition-colors hover:bg-sand"
              >
                {site.email || `Call ${site.phone}`}
              </a>
              <div className="mt-8 flex gap-3">
                {site.social.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`STOARC on ${s.label}`}
                    title={s.label}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-sand/35 transition-colors hover:border-gold hover:bg-gold hover:text-ink"
                  >
                    <SocialIcon label={s.label} />
                  </a>
                ))}
              </div>
            </div>

            <nav aria-label="Footer">
              <p className={heading}>Explore</p>
              <ul className="space-y-2.5">
                {site.nav
                  .filter((item) => item.href !== "#contact")
                  .map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} className={link}>
                        {item.label}
                      </Link>
                    </li>
                  ))}
              </ul>
            </nav>

            <div>
              <p className={heading}>Studio</p>
              <address className="not-italic leading-relaxed">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.address.join(", "))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={link}
                >
                  {site.address.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </a>
              </address>
            </div>

            <div>
              <p className={heading}>Contact</p>
              <ul className="space-y-2.5">
                <li>
                  <a href={`tel:${tel}`} className={link}>
                    {site.phone}
                  </a>
                </li>
                {site.email && (
                  <li>
                    <a href={`mailto:${site.email}`} className={`${link} break-words`}>
                      {site.email}
                    </a>
                  </li>
                )}
                <li>
                  <a href={site.profile.href} target="_blank" rel="noopener" className={link}>
                    Business profile
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-16 flex flex-col gap-2 border-t border-sand/20 pt-6 text-sm text-sand/75 md:flex-row md:justify-between">
            <p>
              © {new Date().getFullYear()} {site.name}. All rights reserved.
            </p>
            <p>Architecture, interiors and planning</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
