import Link from "next/link";
import { CardCarousel } from "../_components/ui/CardCarousel";
import { FeaturedWorkIllustration } from "./FeaturedWorkIllustration";
import { isFeaturedWorkSlug } from "./featured-work-slugs";
import "./featured-work.css";
import "./featured-work-motion.css";

type FeaturedProject = {
  slug: string;
  title: string;
  category: string;
  summary: string;
};

const previousProjectLinks = [
  { fragment: "debby-art-prints", slug: "debby-arts", title: "Debby Art & Prints" },
  { fragment: "email-pa", slug: "email-pa", title: "Email PA" },
  { fragment: "across-the-horizon", slug: "across-the-horizon", title: "Across the Horizon" },
];

export function Projects({ projects }: { projects: readonly FeaturedProject[] }) {
  const examples = projects.flatMap((project) =>
    isFeaturedWorkSlug(project.slug) ? [{ ...project, slug: project.slug }] : [],
  );

  return (
    <section id="moments" className="featured-work" aria-labelledby="work">
      <CardCarousel
        heading={<h2 id="work">Real problems behind the products I build</h2>}
        id="featured-work-list"
        itemLabel="featured example"
        titles={examples.map(({ category }) => category)}
      >
        {examples.map(({ slug, category, summary, title }) => (
          <li key={slug} id={slug === "pay4me-withradius" ? "pay4me" : slug}>
            <FeaturedWorkIllustration slug={slug} />
            <div className="featured-work-caption">
              <div>
                <h3>{category}</h3>
                <p>{summary}</p>
              </div>
              <Link
                className="case-study-link"
                href={`/work/${slug}`}
                aria-label={`Read case study about ${title}`}
              >
                Read case study <span aria-hidden="true">→</span>
              </Link>
            </div>
          </li>
        ))}
      </CardCarousel>
      <div className="site-content">
        {previousProjectLinks.map(({ fragment, slug, title }) => (
          <Link
            key={fragment}
            id={fragment}
            href={`/work/${slug}`}
            className="case-study-link featured-work-previous-project"
          >
            Read the {title} case study <span aria-hidden="true">→</span>
          </Link>
        ))}
        <a href="#experience" className="case-study-link">
          Experience <span aria-hidden="true">→</span>
        </a>
      </div>
    </section>
  );
}
