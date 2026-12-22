import { publicPortfolioService } from "@/modules/composition";
import { publicPageMetadata } from "../_config/site-metadata";
import { ProjectCard } from "../_portfolio/components/ProjectCard";
import { ProjectFilters } from "./_components/ProjectFilters";
import "../_portfolio/components/selected-work.css";
import "./catalogue.css";

export const dynamic = "error";

export const metadata = publicPageMetadata(
  "/work",
  "Work",
  "Selected projects and explorations by Freeman Madudili.",
);

export default async function WorkPage() {
  const projects = await publicPortfolioService.listProjects();

  return (
    <section className="home-section site-page-section" aria-labelledby="catalogue-heading">
      <header className="catalogue-heading">
        <span aria-hidden="true">PORTFOLIO</span>
        <h1 className="page-heading" id="catalogue-heading">
          / SELECTED WORK
        </h1>
      </header>
      <ProjectFilters
        projects={projects.map((project) => ({
          slug: project.slug,
          kind: project.kind,
          card: <ProjectCard project={project} />,
        }))}
      />
    </section>
  );
}
