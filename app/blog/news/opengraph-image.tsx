import { ogFonts, ogSize, renderBloomCard } from "@/lib/og-bloom";

export const runtime = "edge";
export const alt = "News | Robert Gourley";
export const size = ogSize;
export const contentType = "image/png";

/** The share card for the news section, in the same style as the blog's. */
export default async function OGImage() {
  return renderBloomCard({ label: "News", title: "What changed in AI and product design, in plain words.", seed: 21 }, await ogFonts());
}
