import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./style.css";

import type { Entry } from "./data";
import { content, t } from "./i18n";
import { externalLink, h } from "./dom";
import { Terminal } from "./terminal";

const { education, experience, extras, languages, profile, projects, skills } = content;

function entryList(entries: Entry[]): HTMLElement {
  return h(
    "ol",
    { class: "entries" },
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
          e.points.length > 0 && h("ul", { class: "entry-points" }, ...e.points.map((p) => h("li", {}, p))),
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

const terminal = new Terminal();

const hero = h(
  "header",
  { class: "hero" },
  h(
    "div",
    { class: "intro" },
    h(
      "p",
      { class: "status" },
      h("span", { class: "status-dot", "aria-hidden": "true" }),
      `${profile.availability} · ${profile.location}`,
    ),
    h("h1", {}, profile.name),
    h("p", { class: "role" }, profile.role),
    ...profile.summary.map((s) => h("p", { class: "summary" }, s)),
    h("ul", { class: "links" }, ...profile.links.map((l) => h("li", {}, externalLink(l.label, l.href)))),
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
  section("projets", t.nav.projets, entryList(projects)),
  section("experience", t.nav.experience, entryList(experience)),
  section("competences", t.nav.competences, skillsGrid, more),
  section("formation", t.nav.formation, entryList(education)),
  footer,
);

void terminal.connect();
terminal.welcome();
