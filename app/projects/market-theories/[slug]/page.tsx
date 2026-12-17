import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CopyPrompt from "@/components/CopyPrompt";
import Page from "@/components/Page";
import StructuredData from "@/components/StructuredData";
import TheoryChart, { Sure } from "@/components/TheoryChart";
import TheoryScene from "@/components/TheoryScene";
import { agentMarkdown } from "@/lib/agent-views";
import { BASE, TESTED, THEORIES, theoryPath, type Theory } from "@/lib/market-theories";
import prompts from "@/lib/market-theories-prompts.json";
import { pageSchema } from "@/lib/schema";
import { shareImage, shareTags } from "@/lib/share";

interface Props { params: { slug: string } }

const find = (slug: string): Theory | undefined => THEORIES.find((t) => t.slug === slug);
const tested = new Date(`${TESTED}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const dynamicParams = false;
export function generateStaticParams(): { slug: string }[] { return THEORIES.map((t) => ({ slug: t.slug })); }

export function generateMetadata({ params }: Props): Metadata {
  const t = find(params.slug);
  if (!t) return {};
  return {
    alternates: { canonical: theoryPath(t) },
    title: t.seoTitle,
    description: t.seoDescription,
    ...shareTags({ title: t.question, description: `${t.answer} ${t.short}`, path: theoryPath(t), image: `market-theories-${t.slug}`, alt: `${t.question} ${t.answer} ${t.main.title}.`, type: "article" }),
  };
}

export default function TheoryPage({ params }: Props): JSX.Element {
  const t = find(params.slug);
  if (!t) notFound();
  const i = THEORIES.indexOf(t), after = THEORIES[(i + 1) % THEORIES.length], path = `${BASE}/${t.slug}` as const;
  const passed = t.checks.filter((c) => c.a === "Yes").length;
  return (
    <Page agent={agentMarkdown(path)}>
      <StructuredData data={pageSchema({ type: "Article", path, name: t.question, description: t.seoDescription, extra: { headline: t.question, alternativeHeadline: t.seoTitle, image: shareImage(`market-theories-${t.slug}`), dateCreated: TESTED }, crumbs: [["Projects", "/projects"], ["Market Theories", BASE], [t.question, path]] })} />
      <header className="head tfull">
        <Link className="back" href={BASE}>&larr; Market theories</Link>
        <h1>{t.question}</h1>
        <p className="answer">{t.answer}</p>
        <div className="facts">
          <div><span className="k">How sure</span><Sure step={t.step} label={t.sure} /></div>
          <div><span className="k">How big</span><b>{t.size}</b></div>
          <div><span className="k">Checks passed</span><b>{passed} of {t.checks.length}</b></div>
          <div><span className="k">Tested</span><b>{tested}</b></div>
        </div>
      </header>
      <TheoryScene kind={t.scene} label={t.sceneLabel} className="wide21" />

      <div className="tcol">
        <dl className="brief">
          <div><dt className="k">The idea</dt><dd>{t.idea}</dd></div>
          <div><dt className="k">The test</dt><dd>{t.test}</dd></div>
          <div><dt className="k">The result</dt><dd>{t.result}</dd></div>
        </dl>

        <section className="sec">
          <h2><small>Main result</small>{t.main.title}</h2>
          <div className="body2"><p>{t.main.body}</p></div>
          <TheoryChart chart={t.main.chart} />
        </section>

        <section className="sec">
          <h2><small>Five checks</small>{passed === 5 ? "Passed all of them so far" : `Passed ${passed} of 5`}</h2>
          <ul className="tchecks">
            {t.checks.map((c) => <li key={c.q}><div><b>{c.q}</b><p>{c.why}</p></div><i>{c.a}</i></li>)}
          </ul>
        </section>

        <section className="sec">
          <h2><small>Trying to break it</small>What else I looked at</h2>
          {t.findings.map((f) => (
            <section className="tfind" key={f.title}>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
              <TheoryChart chart={f.chart} />
            </section>
          ))}
        </section>

        <section className="sec">
          <h2><small>Next</small>What I&rsquo;d test from here</h2>
          <div className="body2">{t.next.map((n) => <p key={n}>{n}</p>)}</div>
        </section>

        <section className="sec">
          <h2><small>Methodology</small>The fine print</h2>
          <ul className="kv">{t.method.map(([k, v]) => <li key={k}><b>{k}</b><span>{v}</span></li>)}</ul>
        </section>

        <section className="sec">
          <h2><small>Check my work</small>Run it yourself</h2>
          <div className="body2">
            <p>Give this to your coding agent. It holds the full test plan and asks the agent to build its own version, then compare with mine at the end. If it lands somewhere else, I&rsquo;d like to know.</p>
            <p>You need {t.needs}. <a href="https://massive.com/pricing">See the plans</a>.</p>
          </div>
          <CopyPrompt text={prompts[t.slug]} />
          <div className="body2"><p>This describes how markets have behaved. It isn&rsquo;t investment advice.</p></div>
        </section>
      </div>

      <Link className="next" href={theoryPath(after)}>
        <div><span className="k" style={{ textAlign: "left", display: "block" }}>Next theory</span><h3>{after.question}</h3></div>
        <p>{after.answer} {after.short}</p>
      </Link>
    </Page>
  );
}
