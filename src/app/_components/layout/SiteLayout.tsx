import type { ReactNode } from "react";
import "./site-layout.css";

export function SiteLayout({
  children,
  variant = "default",
}: {
  children: ReactNode;
  variant?: "default" | "service";
}) {
  return (
    <div className="public-site">
      <main
        id="main-content"
        className={variant === "service" ? "homepage service-page site-sections" : "homepage"}
        tabIndex={-1}
      >
        {children}
      </main>
    </div>
  );
}
