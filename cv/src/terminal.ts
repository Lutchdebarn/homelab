import { education, experience, profile, projects, skills } from "./data";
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
    desc: "liste des commandes",
    run: () => [
      ["Commandes disponibles :"],
      ...Object.entries(commands)
        .filter(([, c]) => !c.hidden)
        .map(([name, c]): Line => ["  ", cmd(name), " ".repeat(Math.max(1, 12 - name.length)), dim(c.desc)]),
      [dim("Astuces : Tab complète, ↑ ↓ pour l'historique.")],
    ],
  },
  whoami: {
    desc: "qui suis-je ?",
    run: () => [[accent(profile.name), " · ", profile.role], [dim(`${profile.location} · ${profile.availability}`)]],
  },
  about: {
    desc: "présentation",
    run: () => profile.summary.map((s) => [s]),
  },
  projects: {
    desc: "projets principaux",
    run: () => [
      ...projects.map((p): Line => [accent("▸ "), p.title, dim(`  (${p.period})`)]),
      [dim("Détail du homelab : "), cmd("homelab")],
    ],
  },
  homelab: {
    desc: "le serveur qui sert cette page",
    run: () => [
      [accent("Raspberry Pi 3 B+"), dim(" · Debian 13 · 1 Go de RAM")],
      ["├─ Pi-hole ", dim("→"), " dnscrypt-proxy ", dim("→"), " Cloudflare ", dim("(DNS chiffré, DoH)")],
      ["├─ Caddy ", dim("(reverse proxy, TLS wildcard via DNS-01)")],
      ["├─ Uptime Kuma ", dim("→"), " ntfy ", dim("(alertes sur le téléphone)")],
      ["├─ Tailscale ", dim("(accès distant, aucun port ouvert)")],
      ["├─ Ansible ", dim("(toute la config décrite en code)")],
      ["└─ cloudflared ", dim("→"), " ", accent("cette page"), dim("  (mesure : "), cmd("ping"), dim(")")],
      [{ text: "github.com/Lutchdebarn/homelab", href: "https://github.com/Lutchdebarn/homelab" }],
    ],
  },
  skills: {
    desc: "compétences techniques",
    run: () =>
      skills.flatMap((g): Output => [
        [accent(g.name)],
        ["  " + g.items.join(", ")],
        ...(g.learning ? [[dim("  en cours : " + g.learning.join(", "))]] : []),
      ]),
  },
  experience: {
    desc: "parcours professionnel",
    run: () => [
      ...experience.map((e): Line => [dim(e.period.padEnd(11)), e.title, dim(` · ${e.place}`)]),
      ...education.slice(0, 1).map((e): Line => [dim(e.period.padEnd(11)), e.title, dim(` · ${e.place}`)]),
    ],
  },
  contact: {
    desc: "me contacter",
    run: () => profile.links.map((l): Line => [l.label.padEnd(14), { text: l.href.replace("https://", ""), href: l.href }]),
  },
  ls: {
    desc: "lister les fichiers",
    run: () => [[Object.keys(FILES).join("  ")]],
  },
  cat: {
    desc: "afficher un fichier",
    run: (args, term) => {
      const file = args[0];
      if (!file) return [["cat: il manque un nom de fichier (essaie ", cmd("ls"), ")"]];
      const target = FILES[file];
      if (!target) return [[`cat: ${file}: fichier introuvable`]];
      return commands[target].run([], term);
    },
  },
  ping: {
    desc: "mesurer le trajet jusqu'au Pi",
    run: (_args, term) => {
      term.print([[dim("PING pihole (toi → Cloudflare → tunnel → Raspberry Pi)")]]);
      void measureLatency(4).then((ms) =>
        term.print(
          ms === null
            ? [["Le Pi ne répond pas."]]
            : [["Réponse de ", accent("Raspberry Pi, Lausanne"), ` : meilleur temps ${ms} ms`]],
        ),
      );
    },
  },
  clear: {
    desc: "effacer le terminal",
    run: (_args, term) => term.clear(),
  },
  history: { desc: "", hidden: true, run: (_a, term) => term.history.map((c, i) => [dim(String(i + 1).padStart(3) + "  "), c]) },
  pwd: { desc: "", hidden: true, run: () => [["/home/lucas"]] },
  cd: { desc: "", hidden: true, run: () => [["cd: inutile, tout est déjà ici."]] },
  date: { desc: "", hidden: true, run: () => [[new Date().toLocaleString("fr-CH")]] },
  uname: { desc: "", hidden: true, run: () => [["Linux pihole aarch64 GNU/Linux · Raspberry Pi 3 B+"]] },
  echo: { desc: "", hidden: true, run: (args) => [[args.join(" ")]] },
  sudo: {
    desc: "",
    hidden: true,
    run: () => [["lucas n'est pas dans le fichier sudoers. Cet incident sera signalé."]],
  },
  rm: { desc: "", hidden: true, run: () => [["rm: permission refusée. Bien essayé."]] },
  exit: {
    desc: "",
    hidden: true,
    run: () => {
      document.getElementById("projets")?.scrollIntoView({ behavior: "smooth" });
      return [["Pas si vite, la suite du CV est juste en dessous."]];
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
    this.status = h("span", { class: "t-status", "data-state": "pending" }, "connexion au Pi…");
    this.input = h("input", {
      class: "t-input",
      type: "text",
      autocomplete: "off",
      autocapitalize: "off",
      spellcheck: "false",
      "aria-label": "Commande",
      enterkeyhint: "send",
    }) as HTMLInputElement;

    // Phones don't always show an Enter key, so the prompt gets its own run button
    const run = h("button", { type: "button", class: "t-run", "aria-label": "Exécuter la commande" }, "↵");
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
      { class: "t-chips", "aria-label": "Commandes rapides" },
      ...["whoami", "projects", "homelab", "skills", "contact"].map((name) => {
        const b = h("button", { type: "button", class: "t-chip" }, name);
        b.addEventListener("click", () => this.exec(name));
        return b;
      }),
    );

    this.root = h(
      "section",
      { class: "term", "aria-label": "Terminal interactif" },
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

  /** Types a command letter by letter, then runs it. */
  async boot(command: string): Promise<void> {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      await sleep(500);
      for (const ch of command) {
        this.input.value += ch;
        await sleep(70 + Math.random() * 60);
      }
      await sleep(250);
    }
    this.input.value = "";
    this.run(command, false);
    this.print([[dim("Tape "), cmd("help"), dim(" ou clique sur une commande.")]]);
  }

  /** Signature: the real response time of the Pi, shown in the title bar. */
  async connect(): Promise<void> {
    const ms = await measureLatency();
    this.status.dataset.state = ms === null ? "down" : "up";
    this.status.textContent = ms === null ? "Pi injoignable" : `Raspberry Pi, Lausanne · ${ms} ms`;
    this.status.title =
      ms === null
        ? "Le Pi n'a pas répondu"
        : "Temps de réponse mesuré à l'instant : ton navigateur → Cloudflare → tunnel → Pi";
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
      this.print([[`${name}: commande introuvable. Tape `, cmd("help"), "."]]);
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
