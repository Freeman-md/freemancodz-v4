import type { ReactNode } from "react";
import { SiteFooter } from "../layout/SiteFooter";
import { SiteLayout } from "../layout/SiteLayout";

export function ServicePageLayout({ children }: { children: ReactNode }) {
  return (
    <SiteLayout variant="service" footer={<SiteFooter id="services-footer" />}>
      {children}
    </SiteLayout>
  );
}
