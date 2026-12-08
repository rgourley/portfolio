import fs from "fs";
import path from "path";
import { SITE_URL } from "@/lib/site-url";

/*
 * News, a section of the blog at /blog/news. The blog posts are Robert's own writing; these are short stories that AI helps
 * write, so they keep their own list, feed and label. The newsroom (a separate tool on Robert's PC) writes one JSON file per approved story to
 * content/news/stories and its pictures to content/news/media. This file reads them.
 *
 * Drafts: the newsroom's preview starts this site with NEWS_DRAFTS set to its own folder of waiting stories. They are read
 * only by a development server, so a build or a deploy can never contain one.
 */

export const NEWS = {
  name: "Robert Creative News",
  slug: "news",
  path: "/blog/news",
  description: "What changed in AI and product design, in plain words, for people who make products.",
  made: "AI helps find and write these stories, from the sources listed under each one. A person approves every story before it is published.",
} as const;

export interface NewsPicture { file: string; w: number; h: number; alt: string; caption: string; credit: string; license: string; source?: string }
export interface NewsStory {
  slug: string;
  topic?: string;
  headline: string;
  dek?: string;
  summary?: string;
  tested?: string;
  glance?: [string, string][];
  body: string[];
  media?: Record<string, NewsPicture>;
  lead?: string;
  rank?: number;
  related?: { title: string; url: string }[];
  sources?: { title?: string; url: string }[];
  corrections?: { date: string; text: string }[];
  date: string;
  approved?: string;
  /** waiting for approval: shown on this PC only */
  draft?: boolean;
}

const APPROVED = path.join(process.cwd(), "content", "news");
const draftsDir = () => (process.env.NODE_ENV === "development" && process.env.NEWS_DRAFTS) || null;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const FILE = /^[a-z0-9-]+\.(jpg|png)$/;

function readStories(dir: string, draft: boolean): NewsStory[] {
  const folder = path.join(dir, "stories");
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder).filter((f) => f.endsWith(".json")).map((f) => {
    const s = JSON.parse(fs.readFileSync(path.join(folder, f), "utf8")) as NewsStory;
    if (!SLUG.test(s.slug || "") || !s.headline || !Array.isArray(s.body) || !/^\d{4}-\d\d-\d\d$/.test(s.date || "")) throw new Error(`News story ${f} is not complete`);
    return draft ? { ...s, draft: true } : s;
  });
}

/** Every story, newest first. */
export function getNews(): NewsStory[] {
  const stories = readStories(APPROVED, false), drafts = draftsDir();
  if (drafts) for (const d of readStories(drafts, true)) if (!stories.some((s) => s.slug === d.slug)) stories.push(d);
  return stories.sort((a, b) => b.date.localeCompare(a.date) || (a.rank || 9) - (b.rank || 9) || a.slug.localeCompare(b.slug));
}

export const getNewsStory = (slug: string) => getNews().find((s) => s.slug === slug) || null;

/** The picture that stands for the story, in lists and when it is shared. */
export const leadPicture = (s: NewsStory): NewsPicture | null => s.media?.[s.lead || ""] || Object.values(s.media || {})[0] || null;
export const storyPath = (s: { slug: string }) => `${NEWS.path}/${s.slug}`;
export const pictureUrl = (p: NewsPicture) => `${NEWS.path}/media/${p.file}`;

/** A picture's file on disk, or null. Takes the two parts of its address and nothing else. */
export function pictureFile(slug: string, file: string): string | null {
  if (!SLUG.test(slug) || !FILE.test(file)) return null;
  for (const dir of [APPROVED, draftsDir()]) {
    const f = dir && path.join(dir, "media", slug, file);
    if (f && fs.existsSync(f)) return f;
  }
  return null;
}

/** Link targets a story may use: https, or a page of this site. */
export const okLink = (u?: string) => /^(https:\/\/|\/(?!\/))/.test(u || "");
/** A story's text without its markdown marks. */
export const bare = (t?: string) => (t || "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*`]/g, "");
export const minutes = (s: NewsStory) => Math.max(1, Math.round(s.body.join(" ").split(/\s+/).length / 220));

export type NewsPart = { type: "text"; markdown: string } | { type: "picture"; picture: NewsPicture };

/** The body in order: runs of markdown, and the pictures between them. A story holds no HTML, so a "<" is always a plain character. */
export function storyParts(s: NewsStory): { hero: NewsPicture | null; parts: NewsPart[] } {
  const parts: NewsPart[] = [];
  const lead = leadPicture(s);
  const id = (b: string) => b.match(/^!\[\[([a-z0-9-]+)\]\]$/)?.[1];
  // The lead picture goes above the text, unless the story places it further down
  const at = s.body.findIndex((b) => { const p = id(b); return !!p && s.media?.[p] === lead; });
  const hero = at <= 0 ? lead : null;
  s.body.forEach((b, i) => {
    const p = id(b);
    if (p) {
      if (hero && i === at) return;
      const picture = s.media?.[p];
      if (picture) parts.push({ type: "picture", picture });
      return;
    }
    const markdown = /^```/.test(b) ? b : b.split(/(`[^`]+`)/).map((x) => (x.startsWith("`") ? x : x.replace(/</g, "\\<"))).join("");
    const last = parts[parts.length - 1];
    if (last?.type === "text") last.markdown += `\n\n${markdown}`;
    else parts.push({ type: "text", markdown });
  });
  return { hero, parts };
}

const full = (u: string) => (u.startsWith("/") ? SITE_URL + u : u);

/** A story as markdown, for /md/blog/news/<slug>, the page's view for agents and llms-full.txt. */
export function newsMarkdown(s: NewsStory): string {
  const pic = (p: NewsPicture) => `![${p.alt}](${full(pictureUrl(p))})\n${p.caption} Picture: ${p.credit}, ${p.license}`;
  const body = s.body.map((b) => {
    const p = b.match(/^!\[\[([a-z0-9-]+)\]\]$/);
    if (!p) return b.replace(/\]\((\/[^)\s]*)\)/g, (_, u) => `](${full(u)})`);
    return s.media?.[p[1]] ? pic(s.media[p[1]]) : "";
  }).filter(Boolean);
  const list = (title: string, rows: string[]) => (rows.length ? [`## ${title}\n\n${rows.map((r) => `- ${r}`).join("\n")}`] : []);
  return [
    `# ${s.headline}`,
    [`Publication: ${NEWS.name}`, ...(s.draft ? ["Status: draft, waiting for approval"] : []), `Published: ${s.date}`, ...(s.topic ? [`Topic: ${s.topic}`] : []), `URL: ${SITE_URL}${storyPath(s)}`].join("\n"),
    ...(s.dek ? [`> ${s.dek}`] : []),
    ...body,
    ...(s.corrections || []).map((c) => `Correction, ${c.date}: ${c.text}`),
    ...list("At a glance", [...(s.glance || []).map(([k, v]) => `${k}: ${v}`), ...(s.tested ? [`Tested: ${s.tested}`] : [])]),
    ...list("Related", (s.related || []).map((r) => `[${r.title}](${full(r.url)})`)),
    ...list("Sources", (s.sources || []).map((r) => `[${r.title || r.url}](${r.url})`)),
    NEWS.made,
  ].join("\n\n") + "\n";
}
