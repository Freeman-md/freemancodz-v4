import type { ReactNode } from "react";
import { SiteFooter } from "./SiteFooter";
import "./site-layout.css";

const mainClasses = {
  default: "homepage",
  landing: "flex-1 flex flex-col",
  service: "homepage service-page site-sections",
};

export function SiteLayout({
  children,
  footer = <SiteFooter />,
  variant = "default",
}: {
  children: ReactNode;
  footer?: ReactNode;
  variant?: keyof typeof mainClasses;
}) {
  return (
    <div className="public-site" data-has-footer={footer ? "" : undefined}>
      <main id="main-content" className={mainClasses[variant]} tabIndex={-1}>
        {children}
      </main>
      {footer}
    </div>
  );
}
