import { BriefcaseBusiness, Diamond, Mail } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { FooterCopyright } from "./FooterCopyright";
import { SiteWordmark } from "./SiteWordmark";
import "./site-footer.css";

const footerLinks = [
  {
    label: "Portfolio",
    href: "/",
    icon: <BriefcaseBusiness size={17} aria-hidden="true" />,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/freeman-madudili-9864101a2/",
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.57h.05a3.74 3.74 0 0 1 3.36-1.85c3.6 0 4.27 2.37 4.27 5.46v6.27ZM5.35 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12Zm1.78 13.02H3.57V9h3.56v11.45ZM22.23 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.46c.98 0 1.77-.77 1.77-1.73V1.73C24 .77 23.21 0 22.23 0Z" />
      </svg>
    ),
  },
  {
    label: "GitHub",
    href: "https://github.com/Freeman-md",
    icon: (
      <svg width="17" height="17" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656" />
      </svg>
    ),
  },
  {
    label: "Contra",
    href: "https://contra.com/freeman_madudili_xs81lv56",
    icon: <Diamond size={17} aria-hidden="true" />,
  },
  {
    label: "Email",
    href: "mailto:freemanmadudili@gmail.com",
    icon: <Mail size={17} aria-hidden="true" />,
  },
];

export function SiteFooter({ children, id }: { children?: ReactNode; id?: string }) {
  return (
    <footer className="site-footer" id={id} tabIndex={id ? -1 : undefined}>
      <div className="site-content">
        <div className="site-footer-main">
          <div className="site-footer-brand">
            <SiteWordmark />
            <p>Clear interfaces. Reliable workflows.</p>
          </div>
          <nav aria-label="Footer" className="site-footer-links">
            <ul>
              {footerLinks.map(({ label, href, icon }) => (
                <li key={href}>
                  <Link href={href}>
                    {icon}
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <FooterCopyright />
        {children}
      </div>
    </footer>
  );
}
