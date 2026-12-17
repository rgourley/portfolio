import type { Metadata } from "next";
import Link from "next/link";
import Page from "@/components/Page";
import StructuredData from "@/components/StructuredData";
import { Sure } from "@/components/TheoryChart";
import TheoryScene from "@/components/TheoryScene";
import { agentMarkdown } from "@/lib/agent-views";
import { BASE, DESCRIPTION, SEO_TITLE, THEORIES, theoryPath } from "@/lib/market-theories";
import { pageSchema } from "@/lib/schema";
import { shareTags } from "@/lib/share";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: BASE },
  title: SEO_TITLE,
  description: DESCRIPTION,
  ...shareTags({ title: "Traders have theories. I test them.", description: DESCRIPTION, path: BASE, image: "market-theories", alt: "Over a thousand stocks on a dial measured from a round price, with the ones that closed within 25 cents of it in green." }),
};

const RULES: [string, string][] = [
  ["Plan first", "Each test is written down, with its pass mark, before I run it. With enough data you can find a pattern in anything."],
  ["Hold data back", "The most recent years stay out of the main test. They get one run, at the end, to see if the answer repeats."],
  ["Try to break it", "Same test on stocks that shouldn't react, on the wrong day, with the numbers shuffled. A real effect goes away when it should."],
  ["Publish the misses", "Two of the first three missed their mark. They get the same space as the one that didn't."],
];

const NEXT = [
  "Is a stock pulled hardest toward the strike with the most contracts?",
  "Do weekly options pull stocks toward whole dollars?",
  "Does heavy same-day options volume in QQQ and IWM come before a calmer morning?",
];

export default function MarketTheoriesPage(): JSX.Element {
  const list = { mainEntity: { "@type": "ItemList", itemListElement: THEORIES.map((t, i) => ({ "@type": "ListItem", position: i + 1, url: SITE_URL + theoryPath(t), name: t.question })) } };
  return (
    <Page agent={agentMarkdown(BASE)}>
      <StructuredData data={pageSchema({ type: "CollectionPage", path: BASE, name: "Market Theories", description: DESCRIPTION, crumbs: [["Projects", "/projects"], ["Market Theories", BASE]], extra: list })} />
      <header className="thead">
        <TheoryScene kind="ring" label="Over a thousand stocks as dots on a tilted ring. The front of the ring is a round price. Dots turn green as stocks come within 25 cents of one." />
        <h1><span>Traders have theories.</span> <span>I test them here.</span></h1>
        <p className="dek">Everyone who trades has a story about why prices do what they do. I take one at a time and run it against years of US market data.</p>
      </header>

      {THEORIES.map((t, i) => (
        <section className="test" id={t.slug} key={t.slug}>
          <div className="top">
            <div>
              <span className="k">{String(i + 1).padStart(2, "0")}</span>
              <h2><Link href={theoryPath(t)}>{t.question}</Link></h2>
            </div>
            <div>
              <Sure step={t.step} label={t.sure} />
              <p className="answer">{t.answer}</p>
              <p>{t.short}</p>
              <Link className="go" href={theoryPath(t)} aria-label={`See the full test: ${t.question}`}>See the full test &rarr;</Link>
            </div>
          </div>
          <TheoryScene kind={t.scene} label={t.sceneLabel} />
        </section>
      ))}

      <div className="tnotes">
        <section className="sec">
          <h2><small>How</small>Trying not to fool myself</h2>
          <ul className="steps">
            {RULES.map(([t, d]) => <li key={t}><b>{t}</b><p>{d}</p></li>)}
          </ul>
          <div className="body2" style={{ marginTop: "2em" }}><p>I use Claude to help run these. The data comes from the Massive API.</p></div>
        </section>
        <section className="sec">
          <h2><small>Next</small>Still on the list</h2>
          <ol className="issues">
            {NEXT.map((q, i) => <li key={q}><i>{String(i + THEORIES.length + 1).padStart(2, "0")}</i>{q}</li>)}
          </ol>
        </section>
      </div>
    </Page>
  );
}
