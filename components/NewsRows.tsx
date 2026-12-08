import Link from "next/link";
import Image from "next/image";
import { fdate } from "@/lib/blog";
import { leadPicture, minutes, pictureUrl, storyPath, type NewsStory } from "@/lib/news";

/** A story's picture at its own shape, or an empty frame when it has none. */
export function NewsPic({ story, sizes, priority }: { story: NewsStory; sizes: string; priority?: boolean }) {
  const p = leadPicture(story);
  if (!p) return <div className="pic" style={{ aspectRatio: "16/10" }} />;
  return <Image className="pic" src={pictureUrl(p)} alt="" width={p.w} height={p.h} sizes={sizes} priority={priority} quality={82} />;
}

/** The numbered list of stories, on /blog and in the News section. `start` is the number of the first row. */
export default function NewsRows({ stories, start = 1 }: { stories: NewsStory[]; start?: number }) {
  return (
    <ol className="rows">
      {stories.map((s, i) => (
        <li key={s.slug}>
          <Link className="row" href={storyPath(s)} prefetch={false}>
            <span className="n">{String(i + start).padStart(2, "0")}</span>
            <NewsPic story={s} sizes="(max-width: 760px) 260px, 176px" />
            <h3>{s.headline}</h3>
            <span className="meta"><span>{s.draft ? "Draft" : fdate(s.date)}</span><span>{s.topic} &nbsp; {minutes(s)} min</span></span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
