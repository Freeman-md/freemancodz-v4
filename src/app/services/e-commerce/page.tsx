import { publicPageMetadata, siteConfig } from "@/app/_config/site-metadata";
export { ServicesExperience as default } from "../_components/ServicesExperience";

export const metadata = publicPageMetadata(
  "/services/e-commerce",
  "E-commerce Development",
  "Build an online store where shoppers can find products and pay online, with clear order management for staff.",
  {
    url: "/images/services/share-e-commerce.png",
    alt: "E-commerce Development, featuring the JPScents case study",
    width: 1200,
    height: 675,
  },
  { titleSuffix: siteConfig.name, canonicalPath: "/services" },
);
