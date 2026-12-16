import type { ReactNode } from "react";
import { SiteLayout } from "../_components/layout/SiteLayout";

export default function WorkLayout({ children }: { children: ReactNode }) {
  return <SiteLayout>{children}</SiteLayout>;
}
