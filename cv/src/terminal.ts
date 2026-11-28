import { content, t } from "./i18n";
import { externalLink, h } from "./dom";
import { measureLatency } from "./latency";

/** A segment of an output line: plain text, styled text, a link or a clickable command. */
type Seg = string | { text: string; cls?: string; href?: string; cmd?: string };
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
      [accent("Raspberry Pi 3 B+"), dim(T.ram)],
      ["├─ Pi-hole ", dim("→"), " dnscrypt-proxy ", dim("→"), " Cloudflare ", dim(T.doh)],
      ["├─ Caddy ", dim(T.caddy)],
      ["├─ Uptime Kuma ", dim("→"), " ntfy ", dim(T.kuma)],
      ["├─ Tailscale ", dim(T.tailscale)],
      ["├─ Ansible ", dim(T.ansible)],
      ["└─ cloudflared ", dim("→"), " ", accent(T.thisPage), dim(T.measure), cmd("ping"), dim(")")],
      [{ text: "github.com/Lutchdebarn/homelab", href: "https://github.com/Lutchdebarn/homelab" }],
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
      term.print([[dim(T.pingStart)]]);
      void measureLatency(4).then((ms) =>
        term.print(
          ms === null
            ? [[T.pingDown]]
            : [[T.pingOk[0], accent("Raspberry Pi, Lausanne"), `${T.pingOk[1]}${ms} ms`]],
        ),
      );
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

export class Terminal {
  readonly root: HTMLElement;
  readonly history: string[] = [];
  private readonly body: HTMLElement;
  private readonly output: HTMLElement;
  private readonly input: HTMLInputElement;
  private readonly status: HTMLElement;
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
    const run = h("button", { type: "button", class: "t-run", "aria-label": T.run }, "↵");
    run.addEventListener("click", () => this.exec(this.input.value));

    this.output = h("div", { class: "t-output", "aria-live": "polite" });
    this.body = h(
      "div",
      { class: "t-body" },
      this.output,
      h("div", { class: "t-line t-prompt-line" }, h("span", { class: "t-prompt" }, PROMPT), this.input, run),
    );

    const chips = h(
      "div",
      { class: "t-chips", "aria-label": T.quick },
      ...["whoami", "projects", "homelab", "skills", "contact"].map((name) => {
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
    this.print([
      [accent(T.welcome)],
      [dim(T.hint[0]), cmd("help"), dim(T.hint[1])],
    ]);
  }

  /** Signature: the real response time of the Pi, shown in the title bar. */
  async connect(): Promise<void> {
    const ms = await measureLatency();
    this.status.dataset.state = ms === null ? "down" : "up";
    this.status.textContent = ms === null ? T.down : `Raspberry Pi, Lausanne · ${ms} ms`;
    this.status.title =
      ms === null
        ? T.downTitle
        : T.upTitle;
  }

  exec(line: string): void {
    this.input.value = "";
    this.run(line, true);
  }

  clear(): void {
    this.output.replaceChildren();
  }

  private run(line: string, remember: boolean): void {
    const trimmed = line.trim();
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
  }

  private echo(text: string): void {
    this.output.append(h("div", { class: "t-line" }, h("span", { class: "t-prompt" }, PROMPT), " " + text));
  }

  print(lines: Output): void {
    for (const line of lines) {
      this.output.append(h("div", { class: "t-line" }, ...line.map(renderSeg)));
    }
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
    } else if (e.key === "Tab") {
      e.preventDefault();
      this.complete();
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

function renderSeg(seg: Seg): Node {
  if (typeof seg === "string") return document.createTextNode(seg);
  if (seg.href) return externalLink(seg.text, seg.href, "t-link");
  if (seg.cmd) return h("button", { type: "button", class: "t-cmd", "data-cmd": seg.cmd }, seg.text);
  return h("span", { class: seg.cls ?? "" }, seg.text);
}

