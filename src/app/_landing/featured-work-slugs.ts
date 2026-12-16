export type FeaturedWorkSlug = "jpscents" | "pay4me-withradius" | "study-abroad-workflow";

export function isFeaturedWorkSlug(slug: string): slug is FeaturedWorkSlug {
  return slug === "jpscents" || slug === "pay4me-withradius" || slug === "study-abroad-workflow";
}
