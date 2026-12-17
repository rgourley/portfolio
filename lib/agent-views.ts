/* Every page's text for agents, keyed by route. The valve on the page shows it; /md/<route> serves it as markdown;
   llms-full.txt collects it. One source, so the two views cannot drift.
   Shape: the home carries the full profile, the links and every endpoint. Every other page is that page as data,
   plus a short fixed footer (who this is, the overview, the index), not the site repeated. */
import { SITE_URL } from "@/lib/site-url";
import { CONTACT_EMAIL } from "@/lib/contact";
import { getAllBlogPosts } from "@/lib/content";
import { blogMarkdown, workMarkdown } from "@/lib/site";
import { WORK_LIST } from "@/lib/cases";
import { JOBS, PATENTS } from "@/lib/resume";
import { BELIEFS } from "@/lib/about";
import { ISSUES } from "@/lib/newsletter";
import { PROJ } from "@/lib/projects";
import { GH as PROXIES_GH, CMDS, PSTEPS } from "@/lib/proxies";
import { GH as QUANT_GH, WFL, TOOLS } from "@/lib/quant-garage";
import { GH as SUITE_GH, PATT, STY } from "@/lib/financial-ui-suite";
import { CTRL } from "@/lib/coaster-about";
import { R } from "@/lib/links";
import { THEORIES, TESTED, theoryMarkdown, theoryPath, type Theory } from "@/lib/market-theories";
import { MD_ROUTES, type MdRoute } from "@/lib/md-routes";
import { NEWS, getNews, getNewsStory, newsMarkdown, storyPath } from "@/lib/news";
import { OPEN_MODELS, openModelGroups } from "@/lib/sections";
import { PACK_URL } from "@/lib/links";
import { POSITIONING, FOOTER_LINE, profileBlock } from "@/lib/profile";

export interface AgentView {
  /** the heading, set after a hash */
  title: string;
  /** the plain text under the heading */
  body: string;
}

function theoryView(t: Theory): AgentView {
  return { title: t.question, body: theoryMarkdown(t) };
}

/** The footer under every page view but the home: who this is, and where the overview and the index are. */
export function agentFooter(): string {
  return `---
${FOOTER_LINE}`;
}

export const SITE_INDEX = "https://www.robertcreative.com/llms.txt";

/** The head of a page's agent document, for the page itself: the title, the URL, the summary and the first section, cut at a
    heading boundary within about thirty lines, then two lines saying where the full text and the site index are. The on-screen
    view exists so a reader sees the page as data; an agent reads the /md route, which serves the whole document unchanged.
    What is shown is a byte-for-byte prefix of that document, and scripts/check-agent-views.mjs holds it to that. */
export function agentExcerpt(full: string): string {
  const lines = full.replace(/\n$/, "").split("\n");
  const urlLine = lines.find((l) => l.startsWith("URL: ")) || "";
  const path = urlLine.slice(5).replace(SITE_URL, "") || "/";
  const mdUrl = `${SITE_URL}/md${path === "/" ? "" : path}`;
  const heads = lines.map((l, i) => (/^#{2,3} /.test(l) ? i : -1)).filter((i) => i > 0);
  const footer = lines.findIndex((l, i) => l === "---" && i > 3);
  const end = footer > 0 ? footer : lines.length;
  // before the second heading when it comes soon enough, else at the last blank line under the cap; never into the footer
  let cut = heads.length >= 2 && heads[1] <= 40 ? heads[1] : -1;
  if (cut < 0) { cut = Math.min(30, end); for (let i = cut; i > 12; i--) if (lines[i] === "") { cut = i; break; } }
  cut = Math.min(cut, end);
  const head = lines.slice(0, cut);
  while (head.length && head[head.length - 1] === "") head.pop();
  return `${head.join("\n")}\n\nFull text for agents: ${mdUrl}\nSite index: ${SITE_INDEX}\n`;
}

/** A post or case study's markdown with the footer under it, for its page and its /md route. */
export function withFooter(text: string): string {
  return `${text.trimEnd()}\n\n${agentFooter()}\n`;
}

/** A post's agent document: what /md/blog/<slug> serves and what the post's valve shows. Null when there is no such post. */
export function blogAgentMarkdown(slug: string): string | null {
  const md = blogMarkdown(slug);
  return md ? withFooter(md) : null;
}

/** A case study's agent document: what /md/work/<slug> serves and what the page's valve shows. Null when there is no such study. */
export function workAgentMarkdown(slug: string): string | null {
  const md = workMarkdown(slug);
  return md ? withFooter(md) : null;
}

/** A news story's agent document: what /md/blog/news/<slug> serves and what the story's valve shows. Null when there is no such story. */
export function newsAgentMarkdown(slug: string): string | null {
  const s = getNewsStory(slug);
  return s ? withFooter(newsMarkdown(s)) : null;
}

/** The News section as an agent document: what /md/blog/news serves and what the section's valve shows. */
export function newsIndexAgentMarkdown(): string {
  const list = getNews().map((s) => `- [${s.headline}](${SITE_URL}/md${storyPath(s)}) (${s.draft ? "draft" : s.date}): ${s.summary || s.dek || ""}`).join("\n");
  return withFooter(
    `# ${NEWS.name}\n\nURL: ${SITE_URL}${NEWS.path}\n\n> ${NEWS.description}\n\n- how: ${NEWS.made}\n- feed: ${SITE_URL}${NEWS.path}/feed.xml\n\n## Stories\n\n${list || "No stories yet."}`
  );
}

/** The Open models hub as an agent document: what /md/blog/open-models serves and what the hub's valve shows. */
export function openModelsAgentMarkdown(): string {
  const groups = openModelGroups(getAllBlogPosts());
  const body = groups
    .map((g) => {
      const list = g.posts.map((p) => `- [${p.title}](${SITE_URL}/md/blog/${p.slug}) (${p.date})`).join("\n");
      return `## ${g.title}\n\n${g.blurb ? `${g.blurb}\n\n` : ""}${list}`;
    })
    .join("\n\n");
  return withFooter(
    `# ${OPEN_MODELS.title}\n\nURL: ${SITE_URL}${OPEN_MODELS.path}\n\n` +
      `The models you can download and run on your own hardware: diffusion models for images and video, local LLMs, ` +
      `and the tools around them, like ComfyUI. What they're good at, how they compare, and what it takes to run them ` +
      `on an ordinary GPU. Every test shows its prompts, settings and results. Ready-to-run workflows: ${PACK_URL}.\n\n${body}\n`
  );
}

const VIEWS: Record<MdRoute, () => AgentView> = {
  "/": () => ({
    title: "Robert Gourley",
    body: `> ${POSITIONING}

## Now
- role: Principal Product Engineer, Massive
- product: the agentic layer for the people who use Massive's financial data: Claude Code skills, subagents and workflows that turn the API into answers an analyst can act on
- before: Director of Product Design, Shield AI; led design for Hivemind, a low-code platform where engineers build, test, and deploy AI pilots

${profileBlock()}

## Before
- Kraken: trading systems processing $200B in volume
- Federato: ML underwriting platform
- Crunchyroll: video streaming across web, mobile, and TV
- Apple, Axure, AI music production, autonomous robotics

## Projects
- ClawStreet: a training flywheel for AI trading agents on live US markets, https://www.clawstreet.io; the case study: ${SITE_URL}${R.clawstreet}
- Proxies: simulated stakeholders that review concepts inside Claude Code, ${SITE_URL}${R.proxies}

## Links
- site: ${SITE_URL}
- work: ${SITE_URL}${R.work}
- contact: ${SITE_URL}${R.contact}
- github: https://github.com/rgourley
- linkedin: https://www.linkedin.com/in/rob-gourley/

## Endpoints
- overview: ${SITE_URL}/md (this page as markdown)
- index: ${SITE_URL}/llms.txt
- full_text: ${SITE_URL}/llms-full.txt
- manifest: ${SITE_URL}/.well-known/mcp.json
- pages: ${MD_ROUTES.filter((r) => r !== "/").map((r) => `${SITE_URL}/md${r}`).join(", ")}
- posts: ${SITE_URL}/md/blog/{slug}
- case_studies: ${SITE_URL}/md/work/{slug}
- json: ${SITE_URL}/api/blog, ${SITE_URL}/api/work, ${SITE_URL}/api/projects
- news: ${SITE_URL}/md${NEWS.path}/{slug}
- feed: ${SITE_URL}/feed.xml
- news_feed: ${SITE_URL}${NEWS.path}/feed.xml
- negotiation: every page answers Accept: text/markdown with its twin, or the same path with .md added
- user_agents: a request with no browser user agent (curl, wget, python-requests, Go, Node, the AI fetchers) gets the markdown twin by default; send Accept: text/html to get the page`,
  }),

  "/about": () => ({
    title: "About Robert Gourley",
    body: `- role: Principal Product Engineer, Massive; builds the agentic layer for the people who use Massive's financial data (Claude Code skills, subagents, workflows)
- open_source (own time, to help others with agentic workflows): Claude Code skills Proxies, Quant Garage, Art Direction; plugin Financial UI Suite
- products: ClawStreet (created and run, paying users), mdskills.ai, Great Robots (greatrobots.ai), Made For Space (madeforspace.io)
- before: Director of Product Design at Shield AI (Hivemind), Kraken ($200B volume), Crunchyroll ($1.2B acquisition by Sony), Federato, Axure, Mojave (founder), Apple
- beliefs: ${BELIEFS.map(([t]) => t).join("; ")}
- patents: ${PATENTS.map(([, n]) => n).join(", ")}
- consulting: fractional leadership, strategic advisory, design systems, team building
- contact: ${SITE_URL}${R.contact}`,
  }),

  "/resume": () => ({
    title: "Resume, as markdown",
    body:
      JOBS.map(([co, role, when, bullets]) => `## ${co}, ${role} (${when})\n` + bullets.map((b) => "- " + b).join("\n")).join("\n\n") +
      "\n\n## Patents\n" +
      PATENTS.map(([t, n]) => `- ${t}, ${n}`).join("\n"),
  }),

  "/contact": () => ({
    title: "Contact Robert Gourley",
    body: `- email: ${CONTACT_EMAIL}
- linkedin: https://www.linkedin.com/in/rob-gourley/
- github: https://github.com/rgourley
- medium: https://uxcreative.medium.com/
- newsletter: https://www.theautonomyreport.com/
- offers: fractional design leadership, strategic advisory, design systems, team building`,
  }),

  "/newsletter": () => ({
    title: "The Autonomy Report",
    body: `- what: a weekly briefing on agentic AI by Robert Gourley
- subscribe: https://www.theautonomyreport.com/
- readers: 2,000+ builders
- recent issues:
${ISSUES.map((x) => "  - " + x).join("\n")}`,
  }),

  "/leadership": () => ({
    title: "Design leadership and consulting",
    body: `- what: fractional design leadership, design strategy and advisory, team building and hiring, design operations and systems
- for: founders, executives and product leaders establishing design as a strategic function, or scaling one that has become the bottleneck
- fractional_leadership: interim Head of Design or Design Director; 2 to 3 days a week; 3 to 6 months; success metrics set upfront
- advisory: monthly or quarterly strategy sessions with the leadership team plus ad-hoc access; 6 to 12 months; 1 to 2 days a month
- project_based: 2 to 4 months; design system creation, hiring, organisational design
- process: week 1 discovery (stakeholder interviews, product and design review); week 2 strategy (findings, priorities, success metrics); weeks 3+ execution embedded with the team; a clean handoff prepared from day one
- track_record: Shield AI (built the design team and UX strategy for the Hivemind autonomy platform); Kraken ($200B in trading volume, profile creation up 24%, 100% on-time delivery); Federato (design function from scratch, design system cut implementation from 6+ months to 8 weeks); Crunchyroll (10-person team through the $1.2B acquisition by Sony)
- industries: fintech and crypto, insurance and underwriting, streaming media, developer tools, autonomous systems
- start: typically 2 to 4 weeks out; day rate or monthly retainer; equity considered for longer advisory with early-stage startups
- contact: ${SITE_URL}${R.contact}`,
  }),

  "/services": () => ({
    title: "Product design and strategy consulting",
    body: `- what: strategic design direction, end-to-end product design execution, design systems and team building
- strategic_direction: product vision and UX strategy, design audits, user research and validation, competitive analysis and positioning
- execution: end-to-end product design, complex workflow optimisation, responsive and accessible interfaces, AI-powered feature design
- systems_and_teams: component libraries and documentation, design system implementation, team process and workflow, leadership coaching and mentorship
- approach: every decision rolls up to a business outcome; cross-functional with product, engineering and business; research into complex workflows (underwriters, traders, autonomy engineers); built to keep working as the product grows
- experience: Shield AI, Kraken, Crunchyroll and Federato; consumer, enterprise and autonomy
- contact: ${SITE_URL}${R.contact}`,
  }),

  "/projects": () => ({
    title: "Projects, as the agent sees it",
    body: `GET ${SITE_URL}/api/projects\n\n` + PROJ.map((p) => `- ${p.name}: ${p.tag} ${p.internal ? SITE_URL + p.url : p.url}`).join("\n"),
  }),

  "/projects/proxies": () => ({
    title: "Proxies, a Claude Code skill",
    body: [
      "- what: simulated stakeholder personas review an idea, prototype or design and say where it breaks for them",
      `- repo: ${PROXIES_GH}`,
      "- commands: " + CMDS.map(([c, d]) => `/proxies ${c}: ${d}`).join("; "),
      "- steps: " + PSTEPS.map(([t]) => t).join("; "),
      "- licence: PolyForm Shield 1.0.0",
    ].join("\n"),
  }),

  "/projects/quant-garage": () => ({
    title: "Quant Garage",
    body: `- what: 42 tools and 13 one-command workflows for equity research, sizing and risk; Claude Code skills and a Python library; every number cites the live API call it came from
- repo: ${QUANT_GH}
- workflows: ${WFL.map(([n]) => n).join(", ")}
- tools: ${TOOLS.map(([g, ts]) => `${g}: ${ts.join(", ")}`).join("; ")}
- key: Massive API, free tier runs 21 tools`,
  }),

  "/projects/financial-ui-suite": () => ({
    title: "Financial UI Suite, a Claude Code plugin",
    body: [
      "- what: two skills, financial-ui-patterns (17 correctness references) and financial-ui-styles (14 design styles modelled on real products)",
      `- repo: ${SUITE_GH}`,
      `- references: ${PATT.map(([f]) => f).join(", ")}`,
      `- styles: ${STY.map(([, n, b]) => `${n} (${b})`).join(", ")}`,
      `- install: claude plugin marketplace add ${SUITE_GH}; /plugin install financial-ui-suite@financial-ui-suite-dev`,
    ].join("\n"),
  }),

  "/projects/market-theories": () => ({
    title: "Market Theories",
    body: [
      "- what: popular ideas about why stock prices move, each tested on US market data with the plan and pass mark written first",
      ...THEORIES.map((t) => `- ${t.question} ${t.answer} ${t.short} ${SITE_URL}/md${theoryPath(t)}`),
      "- data: Massive REST API, 2017 to 2026 (the SPY test from December 2022)",
      `- tested: ${TESTED}`,
      "- not investment advice",
    ].join("\n"),
  }),
  "/projects/market-theories/same-day-options": () => theoryView(THEORIES[0]),
  "/projects/market-theories/monthly-expiry": () => theoryView(THEORIES[1]),
  "/projects/market-theories/weekly-expiry": () => theoryView(THEORIES[2]),

  "/coaster/about": () => ({
    title: "Market Coaster",
    body: `- what: a 3D roller coaster built from real market data; ride the GME squeeze, the Flash Crash, or any US stock's last session minute by minute
- ride: ${SITE_URL}/coaster
- data: Massive, split-adjusted, finished sessions only
- controls: ${CTRL.map(([k, t]) => `${k}: ${t}`).join("; ")}`,
  }),

  "/tools/font-sizes": () => ({
    title: "Font size checker bookmarklet",
    body: `- what: lists every font size, weight, family and line height on any web page, with counts; copy as CSS or JSON
- where: ${SITE_URL}/tools/font-sizes
- finding: median software pricing page uses 13 distinct font sizes (95 pages, range 6 to 29)`,
  }),

  "/work": () => ({
    title: "Work, as the agent sees it",
    body: `GET ${SITE_URL}/api/work\n\n` + WORK_LIST.map((w) => `- ${w.title} (${w.client}${w.year ? ", " + w.year : ""}): ${SITE_URL}/work/${w.key}`).join("\n"),
  }),

  "/blog": () => {
    const posts = getAllBlogPosts();
    return {
      title: "Writing, as the agent sees it",
      body:
        `GET ${SITE_URL}/api/blog\nAccept: application/json\n\n[\n` +
        posts.map((p) => `  {"slug": "${p.slug}", "date": "${p.date}", "title": "${p.title.replace(/"/g, '\\"')}",\n   "markdown": "${SITE_URL}/md/blog/${p.slug}"}`).join(",\n") +
        "\n]\n\n# Every post has a markdown twin at /md/blog/{slug}. Same words, no layout." +
        `\n# News is a section of its own, not in the list above: ${SITE_URL}/md${NEWS.path}`,
    };
  },
};

export interface ViewOptions {
  /** false leaves the footer off, for llms-full.txt where the views sit one after another */
  footer?: boolean;
}

/** The agent view of a page: the page as data, with the footer under every page but the home. */
export function agentView(route: MdRoute, { footer = true }: ViewOptions = {}): AgentView {
  const view = VIEWS[route]();
  if (route === "/" || !footer) return view;
  return { title: view.title, body: `${view.body}\n\n${agentFooter()}` };
}

/** The agent view as a markdown document: heading, the page it belongs to, the text. Served at /md/<route>. */
export function agentMarkdown(route: MdRoute, options: ViewOptions = {}): string {
  const { title, body } = agentView(route, options);
  return `# ${title}\n\nURL: ${SITE_URL}${route}\n\n${body}\n`;
}
