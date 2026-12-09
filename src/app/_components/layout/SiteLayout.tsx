import type { ReactNode } from "react";
import { Navbar } from "./Navbar";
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
      <Navbar />
      <main
        id="main-content"
        className={variant === "service" ? "homepage service-page" : "homepage"}
        tabIndex={-1}
      >
        {children}
      </main>
    </div>
  );
}
