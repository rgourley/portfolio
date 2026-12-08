import { newsAgentMarkdown } from "@/lib/agent-views";
import { getNews } from "@/lib/news";

export const dynamic = "force-static";
export const dynamicParams = process.env.NODE_ENV === "development";

export function generateStaticParams() {
  return getNews().map((s) => ({ slug: s.slug }));
}

/** A news story as markdown, with the agent footer: the same string the story's valve view shows. */
export function GET(_req: Request, { params }: { params: { slug: string } }) {
  const md = newsAgentMarkdown(params.slug);
  if (!md) return new Response("Not found", { status: 404 });
  return new Response(md, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
