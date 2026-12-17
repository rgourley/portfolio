import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

interface Share { title: string; description: string; path: string; image: string; alt: string; type?: "website" | "article" }

export const shareImage = (name: string): string => `${SITE_URL}/images/og/${name}.jpg`;

/** Open Graph and X tags for a page with its own share image in public/images/og, drawn at 2400 by 1260. */
export function shareTags({ title, description, path, image, alt, type = "website" }: Share): Pick<Metadata, "openGraph" | "twitter"> {
  const images = [{ url: `/images/og/${image}.jpg`, width: 2400, height: 1260, alt }];
  return {
    openGraph: { type, title, description, url: path, siteName: "Robert Gourley", locale: "en_US", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
