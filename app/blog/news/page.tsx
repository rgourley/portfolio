import Link from "next/link";
import type { Metadata } from "next";
import Page from "@/components/Page";
import StructuredData from "@/components/StructuredData";
import { pageSchema } from "@/lib/schema";
import { SITE_URL } from "@/lib/site";
import { newsIndexAgentMarkdown } from "@/lib/agent-views";
import { fdate } from "@/lib/blog";
import { R } from "@/lib/links";
import NewsRows, { NewsPic } from "@/components/NewsRows";
import { NEWS, bare, getNews, minutes, storyPath } from "@/lib/news";

export const metadata: Metadata = {
  alternates: { canonical: NEWS.path, types: { "application/rss+xml": `${NEWS.path}/feed.xml`, "text/markdown": `${NEWS.path}.md` } },
  title: "News | AI and Product Design",
  description: NEWS.description,
  openGraph: { title: "News | AI and Product Design", description: NEWS.description, url: NEWS.path },
};

/** News, a section of the blog: every story, newest first. */
export default function NewsPage() {
  const stories = getNews();
  const [first, ...rest] = stories;
  return (
    <Page agent={newsIndexAgentMarkdown()}>
      <StructuredData data={pageSchema({ type: "CollectionPage", path: NEWS.path, name: "News", description: NEWS.description, crumbs: [["Blog", "/blog"], ["News", NEWS.path]], extra: { mainEntity: { "@type": "ItemList", itemListElement: stories.filter((s) => !s.draft).map((s, i) => ({ "@type": "ListItem", position: i + 1, url: SITE_URL + storyPath(s), name: s.headline })) } } })} />
      <header className="bhead">
        <Link className="back" href={R.blog}>&larr; Writing</Link>
        <h1>News</h1>
        <div className="k"><span>AI models</span><span>AI workflows</span><span>Product design</span></div>
        <p>{NEWS.description}</p>
      </header>
      {first ? (
        <Link className="bfeat" href={storyPath(first)}>
          <NewsPic story={first} priority sizes="(max-width: 760px) 100vw, 690px" />
          <div>
            <div className="meta"><i>{first.draft ? "Draft" : "Latest"}</i> &nbsp; {fdate(first.date)} &nbsp; {minutes(first)} min</div>
            <h2>{first.headline}</h2>
            <p>{bare(first.summary || first.dek)}</p>
            <span className="meta">Read &rarr;</span>
          </div>
        </Link>
      ) : (
        <p className="newsempty">No stories yet.</p>
      )}
      {rest.length > 0 && (
        <section className="lane">
          <div className="lanehead"><h2>Earlier</h2></div>
          <NewsRows stories={rest} start={2} />
        </section>
      )}
      <p className="newsmade">{NEWS.made}</p>
      <div className="foot"><span className="k"><Link href={R.blog}>All writing</Link></span><span className="k">Also as <a href={`${NEWS.path}/feed.xml`}>RSS</a></span></div>
    </Page>
  );
}
