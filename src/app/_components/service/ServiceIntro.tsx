import type { ReactNode } from "react";

export function ServiceIntro({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="service-intro">
      <h1 className="page-heading" id={id}>
        {title}
      </h1>
      {children}
    </header>
  );
}
