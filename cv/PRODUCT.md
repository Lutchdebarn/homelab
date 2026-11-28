# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary: technical evaluators.** Tech leads and Linux / DevOps admins in the canton of Vaud who judge whether Lucas can run real infrastructure. They read the projects closely and open the GitHub repo.
- **Secondary: recruiters / HR.** They scan the page quickly before passing the profile on. The page must be clear and reassuring for them too, but the depth is written for the technical reader.

## Product Purpose

A personal CV site for Lucas Debarnot, a 42 Lausanne student looking for a junior Linux / DevOps administrator job or an internship in the canton of Vaud.

Success: the visitor opens Lucas's GitHub profile (github.com/Lutchdebarn), the primary button, and from there the homelab repository with the real work behind the claims. Contact through LinkedIn follows from that.

## Positioning

The page is itself a proof of skill. It is served from Lucas's own Raspberry Pi at home, through a Cloudflare Tunnel, and measures the real response time of the Pi from the visitor's browser (`/healthz`). The homelab it describes is the server it runs on, and the source is public. A template CV cannot truthfully copy this.

## Operating Context

- Read on desktop by technical evaluators, often next to the GitHub repo. Read on phones too, so mobile must work fully.
- Sent with job applications and shared as a link. A separate PDF CV exists for HR files; it is not on the site.
- Two languages: French at `/` (main market, Vaud) and English at `/eng/`.

## Capabilities and Constraints

- Static site: Vite + TypeScript, no framework. Content lives in `src/data.ts` (FR) and `src/data.en.ts` (EN); UI and terminal strings in `src/i18n.ts`.
- Interactive terminal (help, whoami, projects, homelab, skills, experience, contact, ping, cat, ls…) next to the intro. It invites the visitor to type and does not run a command on load.
- Signature: live latency to the Pi shown in the terminal title bar, plus a `ping` command.
- Served by nginx (unprivileged, read-only container) on a Raspberry Pi 3 B+ (1 GB RAM). The Docker build runs on the Pi.
- Strict CSP: `default-src 'self'`. No external fonts, scripts, images or trackers. Fonts are bundled (IBM Plex Sans / Mono via npm).
- Print stylesheet produces a paper CV without the terminal.
- Undecided: a downloadable PDF on the site.

## Brand Commitments

- **Only true claims.** No skill or project is overstated. Work in progress is labelled as in progress (for example Ansible, Prometheus / Grafana, Vault).
- **No private data.** No address, phone number, birth date or marital status on the public page.
- **Simple English.** The English version stays in short, simple sentences (Lucas is B1) so he can defend every line in an interview.
- **The terminal stays.** The interactive terminal and the live Pi latency are part of the identity of the CV.
- Name: Lucas Debarnot. Links: GitHub (Lutchdebarn), LinkedIn (lucas-debarnot), homelab repo.

## Evidence on Hand

- Public repo: github.com/Lutchdebarn/homelab (README EN/FR, compose, Caddy, Ansible roles, CV source).
- Live site: https://cv.debarnotlucas.com and `/eng/`.
- Real projects with verifiable details: homelab, ft_transcendence (DevOps role), Inception, webserv, other 42 projects.
- Work history: poker trainer (LeKoL), metal construction (T-Metal), croupier (casinos), counter technician (TNT).
- No testimonials, references, certifications or employer logos. Do not invent any.

## Product Principles

1. **Show, then tell.** Every claim should point to something the reader can check: the repo, the live latency, the running site.
2. **Depth for the technical reader, clarity for the quick scan.** The first screen must make sense in seconds; the detail rewards the tech lead who keeps reading.
3. **Honest over impressive.** "In progress" is a strength when it is true.
4. **The homelab is the hero.** The path to GitHub, and from it to the homelab repo, should always be obvious.
5. **Light and fast on a Raspberry Pi.** No dependency or asset the Pi or the CSP cannot serve.

## Accessibility & Inclusion

- Keyboard use of the terminal (Tab completion, history, visible focus) and touch use on phones (run button, quick commands).
- Respects `prefers-reduced-motion` and `prefers-color-scheme`.
