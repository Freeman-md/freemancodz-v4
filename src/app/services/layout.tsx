import type { ReactNode } from "react";
import { SiteFooter } from "@/app/_components/layout/SiteFooter";
import { SiteLayout } from "@/app/_components/layout/SiteLayout";

export default function ServicesLayout({ children }: { children: ReactNode }) {
  return (
    <SiteLayout variant="service" footer={<SiteFooter />}>
      {children}
    </SiteLayout>
  );
}
