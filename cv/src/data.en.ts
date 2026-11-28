// English content, written in simple sentences. Same shape as data.ts (French).
import type { Entry, Link, SkillGroup } from "./data";

export const profile = {
  name: "Lucas Debarnot",
  role: "Junior Linux / DevOps administrator",
  location: "Lausanne, Switzerland",
  availability: "Available full-time",
  summary: [
    "I have been a student at 42 Lausanne since October 2025. I am also a tutor and a member of the student office.",
    "I do the DevOps work for my ft_transcendence team (Docker, CI/CD, nginx/TLS, monitoring). I also run a homelab on a Raspberry Pi, and this page comes from it.",
    "I am looking for a junior Linux / DevOps job or an internship in the canton of Vaud.",
  ],
  links: [
    { label: "GitHub", href: "https://github.com/Lutchdebarn" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/lucas-debarnot" },
  ] satisfies Link[],
  repo: { label: "See the homelab on GitHub", href: "https://github.com/Lutchdebarn/homelab" } satisfies Link,
};

export const projects: Entry[] = [
  {
    period: "2026",
    title: "Homelab on a Raspberry Pi",
    place: "Personal project",
    points: [
      "Ad-blocking DNS (Pi-hole) with encrypted DNS over HTTPS, because my ISP blocks port 53",
      "Caddy reverse proxy with a wildcard Let's Encrypt certificate (DNS-01 challenge)",
      "Remote access with Tailscale, no port open on the router",
      "Monitoring with Uptime Kuma and an external dead man's switch, alerts tested with real outages",
      "Automatic backups, configuration moving to Ansible",
    ],
    tags: ["Linux", "Docker", "Ansible", "DNS", "TLS", "Tailscale"],
    link: { label: "See the repo", href: "https://github.com/Lutchdebarn/homelab" },
  },
  {
    period: "2026",
    title: "DevOps · ft_transcendence",
    place: "42 Lausanne, team project",
    points: [
      "Containerized the stack (NestJS, PostgreSQL, React) with Docker Compose and healthchecks",
      "CI pipeline with GitHub Actions: install, lint, build",
      "nginx reverse proxy with HTTPS and TLS certificates",
      "Monitoring with Prometheus and Grafana (in progress)",
    ],
    tags: ["Docker Compose", "GitHub Actions", "nginx", "Prometheus", "Grafana"],
  },
  {
    period: "2026",
    title: "Docker infrastructure · Inception",
    place: "42 Lausanne",
    points: [
      "8 services with images built from scratch on Alpine: nginx, WordPress (php-fpm), MariaDB, Redis, FTP, Adminer, static site, backups",
      "nginx is the only entry point, in HTTPS (TLS 1.2/1.3), with FastCGI to php-fpm",
      "Passwords in Docker secrets (not visible with docker inspect), healthchecks and start order",
      "Isolated bridge network, persistent volumes, a container that backs up the database",
    ],
    tags: ["Docker", "Docker Compose", "nginx", "MariaDB", "Redis", "Alpine"],
  },
  {
    period: "2026",
    title: "Network & CGI · webserv",
    place: "42 Lausanne, team project",
    points: [
      "Non-blocking HTTP/1.1 server written from scratch in C++98, configured like nginx",
      "Event loop with poll() and full connection lifecycle",
      "CGI support: fork/exec, non-blocking pipes, 502 error when it fails",
    ],
    tags: ["C++98", "HTTP/1.1", "poll()", "CGI"],
  },
  {
    period: "2025–26",
    title: "Other 42 projects",
    place: "42 Lausanne",
    points: [
      "minishell (a shell like bash), pipex, philosophers (threads, mutex)",
      "push_swap (sorting algorithm), fract-ol (fractals with MiniLibX)",
    ],
    tags: ["C", "Unix", "Threads"],
  },
];

export const experience: Entry[] = [
  {
    period: "2025",
    title: "Poker trainer",
    place: "LeKoL, Lausanne",
    points: [
      "Created personal training courses",
      "Understood what each client needed and adapted the content",
      "Followed up with clients after the training",
    ],
  },
  {
    period: "2022–2024",
    title: "Metal construction assistant",
    place: "T-Metal, Montreux",
    points: [
      "Work in the workshop and on building sites",
      "Made and installed metal work (doors, fences, gates)",
      "Welding, measuring, cutting, grinding",
    ],
  },
  {
    period: "2017–2022",
    title: "Croupier, table manager",
    place: "Casinos, Dinant (BE) & Montreux",
    points: [
      "Ran table games (blackjack, roulette, poker, dice)",
      "Watched the tables and advised customers",
      "Counted the chips when opening and closing the tables",
    ],
  },
  {
    period: "2015–2016",
    title: "Counter technician",
    place: "TNT, Lyon",
    points: [
      "Entered and tracked shipments in a transport software (TMS)",
      "Analysed and solved disputes, followed the tracking procedures",
    ],
  },
];

export const education: Entry[] = [
  {
    period: "Since 2025",
    title: "Software developer program (common core)",
    place: "42 Lausanne",
    points: ["Tutor and member of the student office"],
  },
  {
    period: "2017",
    title: "Croupier diploma (French level IV)",
    place: "Cerus Casino, Lyon",
    points: [],
  },
  {
    period: "2015",
    title: "Industrial pipefitter diploma (French level V)",
    place: "AFPA, Lyon",
    points: [],
  },
];

export const skills: SkillGroup[] = [
  {
    name: "Systems & DevOps",
    items: ["Linux / Unix", "Docker, Docker Compose", "GitHub Actions (CI/CD)", "Git"],
    learning: ["Ansible", "Prometheus", "Grafana", "Vault"],
  },
  {
    name: "Network & web",
    items: ["TCP/IP, DNS, DHCP", "HTTP/1.1", "nginx, Caddy (reverse proxy, TLS)", "Tailscale / WireGuard"],
  },
  {
    name: "Languages",
    items: ["C", "C++98", "Bash / Shell", "YAML"],
    learning: ["TypeScript", "Python"],
  },
];

export const languages = [
  { name: "French", level: "C2" },
  { name: "English", level: "B1" },
];

export const extras = {
  permits: "Swiss work permit B · Driving licence B",
  interests: ["CTF (Insomni'hack)", "Boxing", "Fitness", "Skiing", "Poker"],
};
