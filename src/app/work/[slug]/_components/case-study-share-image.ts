const coverDimensions: Record<string, { width: number; height: number } | undefined> = {
  "/images/projects/jpscents.webp": { width: 1600, height: 958 },
  "/images/projects/debby-arts.webp": { width: 1600, height: 958 },
  "/images/work/withradius-hero.jpg": { width: 1340, height: 900 },
  "/images/case-studies/study-abroad-workflow.png": { width: 1200, height: 720 },
  "/images/case-studies/email-pa.webp": { width: 812, height: 604 },
  "/images/work/across-the-horizon.jpg": { width: 1280, height: 720 },
  "/images/case-studies/interface-studies.webp": { width: 812, height: 604 },
  "/images/case-studies/email-sequencer.webp": { width: 812, height: 604 },
  "/images/case-studies/self-healing-backend-operations-system.webp": { width: 812, height: 604 },
};

export function caseStudyShareImage(cover: { source: string; altText: string }) {
  return { url: cover.source, alt: cover.altText, ...coverDimensions[cover.source] };
}
