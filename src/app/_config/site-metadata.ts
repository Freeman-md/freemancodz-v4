import type { Metadata } from "next";

export const SITE_OWNER_NAME = "Freeman Madudili";

const siteName = "Freemancodz";

const fallbackSiteUrl = "https://freemanmadudili.com";

function getSiteUrl() {
  const url = process.env.NEXT_PUBLIC_SITE_URL || fallbackSiteUrl;

  try {
    return new URL(url);
  } catch {
    return new URL(fallbackSiteUrl);
  }
}

export const siteConfig = {
  name: siteName,
  shortName: SITE_OWNER_NAME,
  title: `${siteName} | ${SITE_OWNER_NAME}, Software Engineer`,
  description:
    "Freeman Madudili is a London-based software engineer building intuitive interfaces and reliable workflows that simplify business operations, using AI where it helps.",
  url: getSiteUrl(),
  ogImage: "/opengraph-image",
  keywords: [
    "Freeman Madudili",
    "Software Engineer",
    "AI-assisted engineering",
    "systems engineering",
    "reliable software",
    "scalable systems",
    "workflow automation",
    "frontend engineering",
    "backend operations",
    "production systems",
  ],
};

type ShareImage = {
  url: string;
  alt: string;
  width?: number;
  height?: number;
};

const defaultShareImage: ShareImage = {
  url: siteConfig.ogImage,
  alt: "Freeman Madudili — From first click. To a job well done.",
  width: 1200,
  height: 630,
};

export function publicPageMetadata(
  path: string,
  title: string,
  description: string,
  image = defaultShareImage,
  { titleSuffix = SITE_OWNER_NAME, canonicalPath = path } = {},
): Metadata {
  const pageTitle = path === "/" ? title : `${title} | ${titleSuffix}`;

  const url = new URL(path, siteConfig.url);

  // Next resolves a canonical URL object against the request pathname.
  const canonical = new URL(canonicalPath, siteConfig.url).href;

  const images = [{ ...image, url: new URL(image.url, siteConfig.url) }];

  return {
    title: { absolute: pageTitle },
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      locale: "en_GB",
      siteName: siteConfig.name,
      title: pageTitle,
      description,
      url,
      images,
    },
    twitter: { card: "summary_large_image", title: pageTitle, description, images },
  };
}
