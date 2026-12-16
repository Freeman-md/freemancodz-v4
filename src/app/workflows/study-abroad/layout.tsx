import type { ReactNode } from "react";
import { SiteLayout } from "@/app/_components/layout/SiteLayout";

export default function StudyAbroadLayout({ children }: { children: ReactNode }) {
  return (
    <SiteLayout variant="service" footer={null}>
      {children}
    </SiteLayout>
  );
}
