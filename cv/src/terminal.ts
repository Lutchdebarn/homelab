import { content, t } from "./i18n";
import { externalLink, h } from "./dom";
import { measureLatency } from "./latency";

/** A segment of an output line: plain text, styled text, a link or a clickable command. */
type Seg = string | Node | { text: string; cls?: string; href?: string; cmd?: string };
type Line = Seg[];
type Output = Line[];

interface Command {
  desc: string;
  hidden?: boolean;
  run: (args: string[], term: Terminal) => Output | void;
}

const { education, experience, profile, projects, skills } = content;
const T = t.term;
const PROMPT = "lucas@homelab:~$";
const dim = (text: string): Seg => ({ text, cls: "t-dim" });
const accent = (text: string): Seg => ({ text, cls: "t-accent" });
const cmd = (name: string): Seg => ({ text: name, cmd: name });
/** Tree branch: the rest of the line wraps under its own column, so the tree keeps its shape. */
const branch = (text: string): Seg => ({ text, cls: "t-branch" });

const FILES: Record<string, string> = {
  "about.txt": "about",
  "homelab.md": "homelab",
  "skills.txt": "skills",
  "contact.txt": "contact",
};

const commands: Record<string, Command> = {
  help: {
    desc: T.desc.help,
    run: () => [
      [T.helpTitle],
      ...Object.entries(commands)
        .filter(([, c]) => !c.hidden)
        .map(([name, c]): Line => ["  ", cmd(name), " ".repeat(Math.max(1, 12 - name.length)), dim(c.desc)]),
      [dim(T.helpTips)],
    ],
  },
  whoami: {
    desc: T.desc.whoami,
    run: () => [[accent(profile.name), " · ", profile.role], [dim(`${profile.location} · ${profile.availability}`)]],
  },
  about: {
    desc: T.desc.about,
    run: () => profile.summary.map((s) => [s]),
  },
  projects: {
    desc: T.desc.projects,
    run: () => [
      ...projects.map((p): Line => [accent("▸ "), p.title, dim(`  (${p.period})`)]),
      [dim(T.projectsMore), cmd("homelab")],
    ],
  },
  homelab: {
    desc: T.desc.homelab,
    run: () => [
      ...homelabTree([dim(T.measure), cmd("ping"), dim(")")]),
      [{ text: "github.com/Lutchdebarn/homelab →", href: "https://github.com/Lutchdebarn/homelab", cls: "t-link-strong" }],
    ],
  },
  skills: {
    desc: T.desc.skills,
    run: () =>
      skills.flatMap((g): Output => [
        [accent(g.name)],
        ["  " + g.items.join(", ")],
        ...(g.learning ? [[dim(T.learning + g.learning.join(", "))]] : []),
      ]),
  },
  experience: {
    desc: T.desc.experience,
    run: () => [
      ...experience.map((e): Line => [dim(e.period.padEnd(11)), e.title, dim(` · ${e.place}`)]),
      ...education.slice(0, 1).map((e): Line => [dim(e.period.padEnd(11)), e.title, dim(` · ${e.place}`)]),
    ],
  },
  contact: {
    desc: T.desc.contact,
    run: () => profile.links.map((l): Line => [l.label.padEnd(14), { text: l.href.replace("https://", ""), href: l.href }]),
  },
  ls: {
    desc: T.desc.ls,
    run: () => [[Object.keys(FILES).join("  ")]],
  },
  cat: {
    desc: T.desc.cat,
    run: (args, term) => {
      const file = args[0];
      if (!file) return [[T.catMissing[0], cmd("ls"), T.catMissing[1]]];
      const target = FILES[file];
      if (!target) return [[`cat: ${file}${T.catNotFound}`]];
      return commands[target].run([], term);
    },
  },
  ping: {
    desc: T.desc.ping,
    run: (_args, term) => {
      // The reply line is reserved now and filled later, so it never lands under another command
      const reply = h("span", { class: "t-dim" }, "…");
      void measureLatency(4).then((ms) => {
        reply.replaceChildren(
          ...(ms === null
            ? [T.pingDown]
            : [T.pingOk[0], renderSeg(accent("Raspberry Pi, Lausanne")), `${T.pingOk[1]}${ms} ms`]),
        );
        term.setLatency(ms);
        term.reveal();
      });
      return [[dim(T.pingStart)], [reply]];
    },
  },
  clear: {
    desc: T.desc.clear,
    run: (_args, term) => term.clear(),
  },
  history: { desc: "", hidden: true, run: (_a, term) => term.history.map((c, i) => [dim(String(i + 1).padStart(3) + "  "), c]) },
  pwd: { desc: "", hidden: true, run: () => [["/home/lucas"]] },
  cd: { desc: "", hidden: true, run: () => [[T.cd]] },
  date: { desc: "", hidden: true, run: () => [[new Date().toLocaleString(T.locale)]] },
  uname: { desc: "", hidden: true, run: () => [["Linux pihole aarch64 GNU/Linux · Raspberry Pi 3 B+"]] },
  echo: { desc: "", hidden: true, run: (args) => [[args.join(" ")]] },
  sudo: {
    desc: "",
    hidden: true,
    run: () => [[T.sudo]],
  },
  rm: { desc: "", hidden: true, run: () => [[T.rm]] },
  exit: {
    desc: "",
    hidden: true,
    run: () => {
      document.getElementById("projets")?.scrollIntoView({ behavior: "smooth" });
      return [[T.exit]];
    },
  },
};

/** The homelab as a tree, shared by the `homelab` command and the project block on the page. */
export function homelabTree(lastLine: Seg[]): Output {
  return [
    [accent("Raspberry Pi 3 B+"), dim(T.ram)],
    [branch("├─ "), "Pi-hole ", dim("→"), " dnscrypt-proxy ", dim("→"), " Cloudflare ", dim(T.doh)],
    [branch("├─ "), "Caddy ", dim(T.caddy)],
    [branch("├─ "), "Uptime Kuma ", dim("→"), " ntfy ", dim(T.kuma)],
    [branch("├─ "), "Tailscale ", dim(T.tailscale)],
    [branch("├─ "), "Ansible ", dim(T.ansible)],
    [branch("└─ "), "cloudflared ", dim("→"), " ", accent(T.thisPage), ...lastLine],
  ];
}

export class Terminal {
  readonly root: HTMLElement;
  readonly history: string[] = [];
  private readonly body: HTMLElement;
  private readonly output: HTMLElement;
  private readonly input: HTMLInputElement;
  private readonly status: HTMLElement;
  private latencyLine: HTMLElement | null = null;
  readonly latencyListeners: ((ms: number | null) => void)[] = [];
  private block: HTMLElement | null = null;
  private cursor = 0;

  constructor() {
    this.status = h("span", { class: "t-status", "data-state": "pending" }, T.connecting);
    this.input = h("input", {
      class: "t-input",
      type: "text",
      autocomplete: "off",
      autocapitalize: "off",
      spellcheck: "false",
      "aria-label": T.input,
      enterkeyhint: "send",
      placeholder: T.placeholder,
    }) as HTMLInputElement;

    // Phones don't always show an Enter key, so the prompt gets its own run button
    const run = h("button", { type: "button", class: "t-run", "aria-label": T.run }, enterIcon());
    run.addEventListener("click", () => this.exec(this.input.value));

    this.output = h("div", { class: "t-output", role: "log" });
    this.body = h(
      "div",
      { class: "t-body" },
      this.output,
      h("div", { class: "t-line t-prompt-line" }, h("span", { class: "t-prompt" }, PROMPT), this.input, run),
    );

    const chips = h(
      "div",
      { class: "t-chips", role: "group", "aria-label": T.quick },
      ...["ping", "homelab", "projects", "skills", "contact"].map((name) => {
        const b = h("button", { type: "button", class: "t-chip" }, name);
        b.addEventListener("click", () => this.exec(name));
        return b;
      }),
    );

    this.root = h(
      "section",
      { class: "term", "aria-label": T.region },
      h("div", { class: "t-bar" }, h("span", {}, "lucas@homelab: ~"), this.status),
      this.body,
      chips,
    );

    this.body.addEventListener("click", (e) => {
      const target = e.target as HTMLElement;
      const command = target.closest<HTMLElement>("[data-cmd]");
      if (command?.dataset.cmd) this.exec(command.dataset.cmd);
      else if (!window.getSelection()?.toString()) this.input.focus({ preventScroll: true });
    });
    this.input.addEventListener("keydown", (e) => this.onKey(e));
  }

  /** Invites the visitor to type, instead of running a command on its own. */
  welcome(): void {
    this.latencyLine = h("span", { class: "t-dim" }, T.measuring);
    this.print([[accent(T.welcome)], [this.latencyLine], [dim(T.hint[0]), cmd("help"), dim(T.hint[1])]]);
  }

  /** Signature: the real response time of the Pi, shown in the title bar. */
  async connect(): Promise<void> {
    this.setLatency(await measureLatency());
  }

  /** Updates every place that shows the latency: title bar, welcome line and any listener. */
  setLatency(ms: number | null): void {
    for (const listener of this.latencyListeners) listener(ms);
    this.status.dataset.state = ms === null ? "down" : "up";
    this.status.textContent = ms === null ? T.down : `Raspberry Pi, Lausanne · ${ms} ms`;
    this.status.title = ms === null ? T.downTitle : T.upTitle;
    // The proof, said in a full sentence in the welcome output
    this.latencyLine?.replaceChildren(
      ...(ms === null
        ? [T.latencyDown]
        : [T.latency[0], renderSeg(accent(String(ms))), T.latency[1], renderSeg(cmd("ping"))]),
    );
  }

  exec(line: string): void {
    this.input.value = "";
    this.run(line, true);
  }

  clear(): void {
    this.output.replaceChildren();
    this.block = null;
  }

  private run(line: string, remember: boolean): void {
    const trimmed = line.trim();
    this.block = h("div", { class: "t-block" });
    this.output.append(this.block);
    this.echo(trimmed);
    if (!trimmed) return;
    if (remember) this.history.push(trimmed);
    this.cursor = this.history.length;

    const [name, ...args] = trimmed.split(/\s+/);
    const command = commands[name.toLowerCase()];
    if (!command) {
      this.print([[`${name}${T.notFound}`, cmd("help"), "."]]);
      return;
    }
    const out = command.run(args, this);
    if (out) this.print(out);
    this.reveal();
  }

  /** Shows the start of the new output when it is taller than the terminal, else scrolls to the end. */
  reveal(): void {
    const block = this.block;
    if (!block || !block.isConnected) return;
    const fits = block.offsetHeight + 40 <= this.body.clientHeight;
    this.body.scrollTop = fits ? this.body.scrollHeight : block.offsetTop - 8;
  }

  private echo(text: string): void {
    (this.block ?? this.output).append(h("div", { class: "t-line" }, h("span", { class: "t-prompt" }, PROMPT), " " + text));
  }

  print(lines: Output): void {
    const target = this.block ?? this.output;
    for (const line of lines) target.append(renderLine(line));
    this.body.scrollTop = this.body.scrollHeight;
  }

  private onKey(e: KeyboardEvent): void {
    if (e.key === "Enter") {
      e.preventDefault();
      this.exec(this.input.value);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      this.browse(-1);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      this.browse(1);
    } else if (e.key === "Tab" && !e.shiftKey && this.input.value.trim() !== "") {
      // Only complete when there is something to complete, so Tab can still leave the terminal
      e.preventDefault();
      this.complete();
    } else if (e.key === "Escape") {
      this.input.blur();
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      this.clear();
    }
  }

  private browse(step: number): void {
    if (!this.history.length) return;
    this.cursor = Math.min(this.history.length, Math.max(0, this.cursor + step));
    this.input.value = this.history[this.cursor] ?? "";
  }

  private complete(): void {
    const value = this.input.value;
    const parts = value.split(/\s+/);
    const pool = parts.length > 1 ? Object.keys(FILES) : Object.keys(commands).filter((c) => !commands[c].hidden);
    const word = parts[parts.length - 1];
    const matches = pool.filter((p) => p.startsWith(word));
    if (matches.length === 1) {
      parts[parts.length - 1] = matches[0];
      this.input.value = parts.join(" ") + (parts.length === 1 ? " " : "");
    } else if (matches.length > 1) {
      this.echo(value);
      this.print([[matches.join("  ")]]);
    }
  }
}

export function renderLine(line: Line): HTMLElement {
  const [first, ...rest] = line;
  if (typeof first === "object" && !(first instanceof Node) && first.cls === "t-branch") {
    return h("div", { class: "t-line t-tree" }, renderSeg(first), h("span", {}, ...rest.map(renderSeg)));
  }
  return h("div", { class: "t-line" }, ...line.map(renderSeg));
}

function renderSeg(seg: Seg): Node {
  if (typeof seg === "string") return document.createTextNode(seg);
  if (seg instanceof Node) return seg;
  if (seg.href) return externalLink(seg.text, seg.href, seg.cls ? `t-link ${seg.cls}` : "t-link");
  if (seg.cmd) return h("button", { type: "button", class: "t-cmd", "data-cmd": seg.cmd }, seg.text);
  return h("span", { class: seg.cls ?? "" }, seg.text);
}

/** Return-key icon (lucide "corner-down-left"), drawn as SVG instead of a text glyph. */
function enterIcon(): SVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.75");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  for (const d of ["M9 10 4 15l5 5", "M20 4v7a4 4 0 0 1-4 4H4"]) {
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  return svg;
}
