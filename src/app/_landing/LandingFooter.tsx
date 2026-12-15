import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { WORKFLOW_ASSESSMENT_SECTION } from "@/contracts/workflow-assessment.contract";
import { footerLinks, topics } from "./content";
import { ExperienceDisclosure } from "./ExperienceDisclosure";

export function LandingFooter({ experience }: { experience: ReactNode }) {
  return (
    <footer className="bg-brand-blue text-white px-4 md:px-6 pt-14 pb-10">
      <div className="mx-auto max-w-site">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-8">
          <div className="max-w-md">
            <span
              aria-label="Freeman Madudili"
              className="inline-flex items-center gap-2 select-none"
            >
              <span aria-hidden="true" className="h-3.5 w-3.5 rounded-full shrink-0 bg-white" />
              <span className="text-heading-l tracking-tight text-white">Freeman</span>
            </span>
            <p className="mt-3 text-body-m text-white/60">Clear interfaces. Reliable workflows.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2 md:pt-1">
            {footerLinks.map(({ label, href }) => (
              <Link
                key={href}
                href={href}
                className="text-body-m text-white/60 hover:text-white transition-colors duration-200"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <nav
          aria-label="Services and projects"
          className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-1 text-body-s text-white/50"
        >
          {[
            ...topics,
            { label: "Workflow assessment", href: WORKFLOW_ASSESSMENT_SECTION },
            { label: "Experience", href: "#experience" },
          ].map(({ label, href }, index) => (
            <Fragment key={label}>
              {index > 0 && (
                <span aria-hidden="true" className="text-white/25">
                  ·
                </span>
              )}
              {href === "#experience" ? (
                <a className="hover:text-white/90 transition-colors duration-200" href={href}>
                  {label}
                </a>
              ) : (
                <Link className="hover:text-white/90 transition-colors duration-200" href={href}>
                  {label}
                </Link>
              )}
            </Fragment>
          ))}
        </nav>
        <span className="mt-6 block text-body-s text-white/50">© 2026 Freeman Madudili.</span>
        <ExperienceDisclosure>{experience}</ExperienceDisclosure>
      </div>
    </footer>
  );
}
