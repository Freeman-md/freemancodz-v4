import { publicPortfolioService } from "@/modules/composition";
import { SiteFooter } from "./_components/layout/SiteFooter";
import { SiteLayout } from "./_components/layout/SiteLayout";
import { publicPageMetadata, siteConfig } from "./_config/site-metadata";
import { ExperienceDisclosure } from "./_landing/ExperienceDisclosure";
import { LandingOffers } from "./_landing/LandingOffers";
import { LandingHero } from "./_landing/LandingHero";
import { Faq } from "./_landing/LandingFaq";
import { Projects } from "./_landing/LandingProjects";
import { Closing, Process, Results } from "./_landing/LandingSections";
import { TopicRail } from "./_landing/TopicRail";
import { profiles } from "./_portfolio/components/Contact";
import { ExperienceTimeline } from "./_portfolio/components/ExperienceTimeline";
import "./_landing/landing-utilities.css";
import "./_landing/landing.css";
import "./_portfolio/components/experience.css";

export const dynamic = "error";

export const metadata = publicPageMetadata("/", siteConfig.title, siteConfig.description);

export default async function HomePage() {
  const { profile, experience, featured } = await publicPortfolioService.getHomepage();

  const identity = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${siteConfig.url.origin}/#website`,
        name: siteConfig.name,
        alternateName: siteConfig.shortName,
        url: siteConfig.url.href,
      },
      {
        "@type": "Person",
        "@id": `${siteConfig.url.origin}/#person`,
        name: profile.name,
        jobTitle: profile.headline,
        url: siteConfig.url.href,
        description: profile.intro,
        sameAs: Object.values(profiles),
        image: new URL("/images/homepage/hero-slope-v3.png", siteConfig.url).href,
      },
    ],
  };

  return (
    <div className="studio-landing">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(identity).replace(/</g, "\\u003c"),
        }}
      />
      <SiteLayout
        variant="landing"
        footer={
          <SiteFooter>
            <ExperienceDisclosure>
              <div className="landing-experience-content">
                <p>{profile.philosophy}</p>
                <ExperienceTimeline experienceStops={experience} />
              </div>
            </ExperienceDisclosure>
          </SiteFooter>
        }
      >
        <LandingHero />
        <TopicRail />
        <Process />
        <LandingOffers />
        <Projects projects={featured} />
        <Results />
        <Faq />
        <Closing />
      </SiteLayout>
    </div>
  );
}
