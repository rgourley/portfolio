import { NEWS, bare, getNews } from "@/lib/news";
import { rssFeed } from "@/lib/rss";

export const dynamic = "force-static";

/** The news on its own. The site's main feed stays the blog. */
export function GET() {
  return rssFeed({
    title: NEWS.name,
    link: NEWS.path,
    description: NEWS.description,
    self: `${NEWS.path}/feed.xml`,
    base: NEWS.path,
    posts: getNews().filter((s) => !s.draft).slice(0, 30).map((s) => ({ slug: s.slug, title: s.headline, date: s.approved || s.date, description: bare(s.summary || s.dek) })),
  });
}
