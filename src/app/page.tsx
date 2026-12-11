import type { Metadata } from "next";
import { publicPortfolioService } from "@/modules/composition";
import { siteConfig } from "./_config/site-metadata";
import { LandingOffers } from "./_landing/LandingOffers";
import { LandingFooter } from "./_landing/LandingFooter";
import { LandingHeader, LandingHero } from "./_landing/LandingHero";
import { Closing, Faq, Process, Projects, Results, TopicRail } from "./_landing/LandingSections";
import { profiles } from "./_portfolio/components/Contact";
import { ExperienceTimeline } from "./_portfolio/components/ExperienceTimeline";
import "./_landing/landing-utilities.css";
import "./_landing/landing.css";
import "./_portfolio/components/experience.css";

export const dynamic = "error";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const { profile, experience } = await publicPortfolioService.getHomepage();

  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${siteConfig.url.origin}/#person`,
    name: profile.name,
    jobTitle: profile.headline,
    url: siteConfig.url.toString(),
    description: profile.intro,
    sameAs: Object.values(profiles),
    image: new URL("/images/homepage/hero-slope-v3.png", siteConfig.url).href,
  };

  return (
    <div className="studio-landing">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(person).replace(/</g, "\\u003c"),
        }}
      />
      <a href="#main-content" className="landing-skip">
        Skip to content
      </a>
      <main id="main-content" tabIndex={-1} className="flex-1 flex flex-col">
        <LandingHeader />
        <LandingHero />
        <TopicRail />
        <Process />
        <LandingOffers />
        <Projects />
        <Results />
        <Faq />
        <Closing />
        <LandingFooter
          experience={
            <div className="landing-experience-content">
              <p>{profile.philosophy}</p>
              <ExperienceTimeline experienceStops={experience} />
            </div>
          }
        />
      </main>
    </div>
  );
}
