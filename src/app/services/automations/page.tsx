import { publicPageMetadata, siteConfig } from "@/app/_config/site-metadata";
export { ServicesExperience as default } from "../_components/ServicesExperience";

export const metadata = publicPageMetadata(
  "/services/automations",
  "AI Systems & Workflow Automation",
  "Connect the tools your team already uses, reduce repetitive work and route requests to the right person.",
  {
    url: "/images/services/share-automations.png",
    alt: "AI Systems & Workflow Automation, featuring the Email PA case study",
    width: 1200,
    height: 675,
  },
  { titleSuffix: siteConfig.name, canonicalPath: "/services" },
);
