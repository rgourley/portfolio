import fs from "fs";
import { getNews, pictureFile } from "@/lib/news";

export const dynamic = "force-static";
export const dynamicParams = process.env.NODE_ENV === "development";

export function generateStaticParams() {
  return getNews().flatMap((s) => Object.values(s.media || {}).map((m) => { const [slug, file] = m.file.split("/"); return { slug, file }; }));
}

/** A story's picture, from the folder the newsroom writes. Built as static files. */
export function GET(_req: Request, { params }: { params: { slug: string; file: string } }) {
  const f = pictureFile(params.slug, params.file);
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(fs.readFileSync(f)), { headers: { "Content-Type": f.endsWith(".png") ? "image/png" : "image/jpeg" } });
}
