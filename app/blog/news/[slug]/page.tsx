import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import Page from "@/components/Page";
import PostBody from "@/components/PostBody";
import StructuredData from "@/components/StructuredData";
import { breadcrumbSchema, personRef, WEBSITE_ID } from "@/lib/schema";
import { SITE_URL } from "@/lib/site";
import { newsAgentMarkdown } from "@/lib/agent-views";
import { fdate } from "@/lib/blog";
import { NEWS, bare, getNews, getNewsStory, leadPicture, minutes, okLink, pictureUrl, storyParts, storyPath, type NewsPicture } from "@/lib/news";

// Only the stories that exist when the site is built have a page; any other address is a 404
export const dynamicParams = process.env.NODE_ENV === "development";

export function generateStaticParams() {
  return getNews().map((s) => ({ slug: s.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const s = getNewsStory(params.slug);
  if (!s) return { title: "Story Not Found" };
  const description = bare(s.dek || s.summary), p = leadPicture(s);
  const image = p ? { url: SITE_URL + pictureUrl(p), alt: p.alt, width: p.w, height: p.h } : { url: `${SITE_URL}${NEWS.path}/opengraph-image` };
  return {
    title: s.headline,
    description,
    alternates: { canonical: storyPath(s), types: { "text/markdown": `${storyPath(s)}.md` } },
    ...(s.draft ? { robots: { index: false, follow: false } } : {}),
    openGraph: { title: s.headline, description, url: storyPath(s), type: "article", publishedTime: s.approved || s.date, images: [image] },
    twitter: { card: "summary_large_image", title: s.headline, description, images: [image.url] },
  };
}

function Figure({ picture: p, hero }: { picture: NewsPicture; hero?: boolean }) {
  return (
    <figure className={hero ? "hero" : undefined}>
      <Image className="pic" src={pictureUrl(p)} alt={p.alt} width={p.w} height={p.h} priority={hero} sizes={hero ? "(max-width: 1200px) 100vw, 1184px" : "(max-width: 760px) 100vw, 760px"} quality={88} />
      <figcaption>{p.caption} Picture: {okLink(p.source) ? <a href={p.source}>{p.credit}</a> : p.credit}, {p.license}</figcaption>
    </figure>
  );
}

export default function NewsStoryPage({ params }: { params: { slug: string } }) {
  const s = getNewsStory(params.slug);
  if (!s) notFound();
  const { hero, parts } = storyParts(s);
  const lead = leadPicture(s);
  const all = getNews();
  const next = all.length > 1 ? all[(all.findIndex((x) => x.slug === s.slug) + 1) % all.length] : null;
  const url = SITE_URL + storyPath(s);
  const facts: [string, string][] = [...(s.glance || []), ...(s.tested ? [["Tested", s.tested] as [string, string]] : [])];
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsArticle",
        "@id": `${url}#article`,
        mainEntityOfPage: { "@type": "WebPage", "@id": url },
        url,
        headline: s.headline,
        description: bare(s.dek || s.summary),
        ...(lead ? { image: [SITE_URL + pictureUrl(lead)] } : {}),
        datePublished: s.approved || s.date,
        dateModified: s.corrections?.[s.corrections.length - 1]?.date || s.approved || s.date,
        inLanguage: "en-US",
        articleSection: s.topic,
        isPartOf: { "@id": WEBSITE_ID },
        author: { "@type": "Organization", name: NEWS.name, url: `${SITE_URL}${NEWS.path}` },
        publisher: personRef,
      },
      breadcrumbSchema([["Blog", "/blog"], ["News", NEWS.path], [s.headline, storyPath(s)]]),
    ],
  };
  return (
    <Page agent={newsAgentMarkdown(s.slug) || ""}>
      {!s.draft && <StructuredData data={schema} />}
      <article className="post news">
        <div className="wide">
          <Link className="back" href={NEWS.path}>&larr; News</Link>
          {s.draft && <p className="newsdraft">Draft. Waiting for approval, and only shown on this PC.</p>}
          <h1>{s.headline}</h1>
        </div>
        <div className="col lead">
          {s.dek && <p className="dek">{bare(s.dek)}</p>}
          <div className="meta"><span>{fdate(s.date)}</span>{s.topic && <span>{s.topic}</span>}<span>{minutes(s)} min read</span></div>
        </div>
        {hero && <Figure picture={hero} hero />}
        <div className="col">
          <div className="body">
            {parts.map((p, i) => (p.type === "text" ? <PostBody key={i} content={p.markdown} dims={{}} /> : <Figure key={i} picture={p.picture} />))}
            {(s.corrections || []).map((c) => <p key={c.date + c.text} className="newsfix"><strong>Correction, {fdate(c.date)}.</strong> {bare(c.text)}</p>)}
          </div>
          <div className="newsfacts">
            {facts.length > 0 && <section><h2>At a glance</h2><dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{bare(v)}</dd></div>)}</dl></section>}
            {!!s.related?.length && <section><h2>Related</h2><ul>{s.related.filter((r) => okLink(r.url)).map((r) => <li key={r.url}><a href={r.url}>{r.title}</a></li>)}</ul></section>}
            {!!s.sources?.length && <section><h2>Sources</h2><ul>{s.sources.filter((r) => okLink(r.url)).map((r) => <li key={r.url}><a href={r.url} target="_blank" rel="noopener noreferrer">{r.title || r.url}</a></li>)}</ul></section>}
            <p className="newsmade">{NEWS.made}</p>
          </div>
          {next && (
            <Link className="next" href={storyPath(next)}>
              <div><span className="k">Next</span><h3>{next.headline}</h3></div>
            </Link>
          )}
        </div>
      </article>
    </Page>
  );
}
