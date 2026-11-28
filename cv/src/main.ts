import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./style.css";

import type { Entry } from "./data";
import { content, t } from "./i18n";
import { externalLink, h } from "./dom";
import { homelabTree, renderLine, Terminal } from "./terminal";

const { education, experience, extras, languages, profile, projects, skills } = content;

function entryList(entries: Entry[], compact = false): HTMLElement {
  return h(
    "ol",
    { class: compact ? "entries entries-compact" : "entries" },
    ...entries.map((e) =>
      h(
        "li",
        { class: "entry" },
        h("p", { class: "entry-period" }, e.period),
        h(
          "div",
          { class: "entry-body" },
          h("h3", {}, e.title),
          h("p", { class: "entry-place" }, e.place),
          e.points.length > 0 &&
            (compact
              ? h("p", { class: "entry-summary" }, e.points.join(" · "))
              : h("ul", { class: "entry-points" }, ...e.points.map((p) => h("li", {}, p)))),
          e.tags && h("ul", { class: "tags", "aria-label": t.tagsLabel }, ...e.tags.map((tag) => h("li", {}, tag))),
          e.link && externalLink(e.link.label + " →", e.link.href, "entry-link"),
        ),
      ),
    ),
  );
}

function section(id: string, title: string, ...content: (HTMLElement | false)[]): HTMLElement {
  return h("section", { id, class: "section", "aria-labelledby": `${id}-title` }, h("h2", { id: `${id}-title` }, title), ...content.filter(Boolean) as HTMLElement[]);
}

/** The one primary action of the page: open the GitHub profile. */
function primaryButton(label: string, href: string): HTMLElement {
  const a = externalLink(label, href, "button-primary");
  a.append(arrowIcon());
  return a;
}

function arrowIcon(): SVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  for (const [k, v] of Object.entries({ viewBox: "0 0 24 24", width: "16", height: "16", fill: "none", stroke: "currentColor", "stroke-width": "1.75", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" })) svg.setAttribute(k, v);
  for (const d of ["M7 17 17 7", "M7 7h10v10"]) {
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  return svg;
}

const terminal = new Terminal();

/** The homelab gets its own block: it is the server this page runs on, with the latency measured live. */
function homelabFeature(p: Entry): HTMLElement {
  const live = h("span", { class: "t-accent" }, " · … ms");
  terminal.latencyListeners.push((ms) => {
    live.textContent = ms === null ? t.feature.down : ` · ${ms}${t.feature.now}`;
  });
  return h(
    "article",
    { class: "feature", "aria-labelledby": "feature-title" },
    h("p", { class: "feature-meta" }, `${p.place} · ${p.period}`),
    h("h3", { id: "feature-title" }, p.title),
    h("ul", { class: "entry-points" }, ...p.points.map((pt) => h("li", {}, pt))),
    h("div", { class: "feature-tree", "aria-label": "Architecture" }, ...homelabTree([live]).map(renderLine)),
    p.tags && h("ul", { class: "tags", "aria-label": t.tagsLabel }, ...p.tags.map((tag) => h("li", {}, tag))),
    h("div", { class: "actions" }, secondaryButton(t.feature.repo, "https://github.com/Lutchdebarn/homelab")),
  );
}

function secondaryButton(label: string, href: string): HTMLElement {
  const a = externalLink(label, href, "button-secondary");
  a.append(arrowIcon());
  return a;
}

const hero = h(
  "header",
  { class: "hero" },
  h(
    "div",
    { class: "intro" },
    h(
      "p",
      { class: "status" },
      `${profile.availability} · ${profile.location}`,
    ),
    h("h1", {}, profile.name),
    h("p", { class: "role" }, profile.role),
    ...profile.summary.map((s) => h("p", { class: "summary" }, s)),
    h(
      "div",
      { class: "actions" },
      primaryButton(profile.github.label, profile.github.href),
      // GitHub is already the primary button, so only the other links stay here
      h(
        "ul",
        { class: "links" },
        ...profile.links.filter((l) => l.href !== profile.github.href).map((l) => h("li", {}, externalLink(l.label, l.href))),
      ),
    ),
  ),
  terminal.root,
);

const nav = h(
  "nav",
  { class: "nav", "aria-label": "Sections" },
  h("a", { href: "#top", class: "nav-name" }, "Lucas Debarnot"),
  h(
    "ul",
    {},
    ...Object.entries(t.nav).map(([id, label]) => h("li", {}, h("a", { href: `#${id}` }, label))),
    h("li", {}, h("a", { href: t.switchHref, class: "nav-lang", "aria-label": t.switchTitle, title: t.switchTitle, hreflang: t.switchHref === "/" ? "fr" : "en" }, t.switchLabel)),
  ),
);

const skillsGrid = h(
  "div",
  { class: "skills" },
  ...skills.map((g) =>
    h(
      "div",
      { class: "skill-group" },
      h("h3", {}, g.name),
      h("ul", {}, ...g.items.map((i) => h("li", {}, i))),
      g.learning && h("p", { class: "learning" }, t.learning + g.learning.join(", ")),
    ),
  ),
);

const more = h(
  "div",
  { class: "more" },
  h(
    "div",
    {},
    h("h3", {}, t.sections.languages),
    h("ul", { class: "plain" }, ...languages.map((l) => h("li", {}, l.name, h("span", { class: "muted" }, " · " + l.level)))),
  ),
  h("div", {}, h("h3", {}, t.sections.permits), h("p", {}, extras.permits)),
  h("div", {}, h("h3", {}, t.sections.interests), h("p", {}, extras.interests.join(" · "))),
);

const linkedin = profile.links.find((l) => l.label === "LinkedIn")!;
const closing = h(
  "section",
  { class: "closing", "aria-labelledby": "closing-title" },
  h("h2", { id: "closing-title" }, t.closing.title),
  h("p", {}, t.closing.text),
  h(
    "div",
    { class: "actions" },
    primaryButton(profile.github.label, profile.github.href),
    externalLink(t.closing.contact, linkedin.href, "secondary-link"),
  ),
);

const footer = h(
  "footer",
  { class: "footer" },
  h(
    "p",
    {},
    t.footer,
    externalLink(t.source, "https://github.com/Lutchdebarn/homelab"),
  ),
);

const app = document.getElementById("app")!;
app.id = "top";
app.replaceChildren(
  nav,
  hero,
  section("projets", t.nav.projets, homelabFeature(projects[0]), entryList(projects.slice(1))),
  section("experience", t.nav.experience, h("p", { class: "section-intro" }, t.experienceIntro), entryList(experience, true)),
  section("competences", t.nav.competences, skillsGrid, more),
  section("formation", t.nav.formation, entryList(education)),
  closing,
  footer,
);

void terminal.connect();
terminal.welcome();
