import type { ReactNode } from "react";
import { SiteLayout } from "@/app/_components/layout/SiteLayout";

export default function ServicesLayout({ children }: { children: ReactNode }) {
  return <SiteLayout variant="service">{children}</SiteLayout>;
}
