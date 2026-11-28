import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./style.css";

import { education, experience, extras, languages, profile, projects, skills, type Entry } from "./data";
import { externalLink, h } from "./dom";
import { Terminal } from "./terminal";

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
          e.tags && h("ul", { class: "tags", "aria-label": "Technologies" }, ...e.tags.map((t) => h("li", {}, t))),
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
    ...[
      ["projets", "Projets"],
      ["experience", "Expérience"],
      ["competences", "Compétences"],
      ["formation", "Formation"],
    ].map(([id, label]) => h("li", {}, h("a", { href: `#${id}` }, label))),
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
      g.learning && h("p", { class: "learning" }, "En cours : " + g.learning.join(", ")),
    ),
  ),
);

const more = h(
  "div",
  { class: "more" },
  h(
    "div",
    {},
    h("h3", {}, "Langues"),
    h("ul", { class: "plain" }, ...languages.map((l) => h("li", {}, l.name, h("span", { class: "muted" }, " · " + l.level)))),
  ),
  h("div", {}, h("h3", {}, "Permis"), h("p", {}, extras.permits)),
  h("div", {}, h("h3", {}, "Centres d'intérêt"), h("p", {}, extras.interests.join(" · "))),
);

const footer = h(
  "footer",
  { class: "footer" },
  h(
    "p",
    {},
    "Cette page est servie depuis un Raspberry Pi à Lausanne, via un Cloudflare Tunnel. ",
    externalLink("Code source", "https://github.com/Lutchdebarn/homelab"),
  ),
);

const app = document.getElementById("app")!;
app.id = "top";
app.replaceChildren(
  nav,
  hero,
  section("projets", "Projets", entryList(projects)),
  section("experience", "Expérience", entryList(experience)),
  section("competences", "Compétences", skillsGrid, more),
  section("formation", "Formation", entryList(education)),
  footer,
);

void terminal.connect();
void terminal.boot("homelab");
