export interface Link {
  label: string;
  href: string;
}

export interface Entry {
  period: string;
  title: string;
  place: string;
  points: string[];
  tags?: string[];
  link?: Link;
}

export interface SkillGroup {
  name: string;
  items: string[];
  learning?: string[];
}

export const profile = {
  name: "Lucas Debarnot",
  role: "Administrateur Linux / DevOps junior",
  location: "Lausanne, Vaud",
  availability: "Disponible à 100 %",
  summary: [
    "Étudiant à 42 Lausanne depuis octobre 2025, tuteur et membre du bureau des étudiants.",
    "En charge du DevOps de l'équipe ft_transcendence (Docker, CI/CD, nginx/TLS, monitoring), j'administre aussi un homelab sur Raspberry Pi. Cette page en est servie.",
    "Je recherche un poste d'administrateur Linux / DevOps junior ou un stage dans le canton de Vaud.",
  ],
  links: [
    { label: "GitHub", href: "https://github.com/Lutchdebarn" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/lucas-debarnot" },
  ] satisfies Link[],
  repo: { label: "Voir le homelab sur GitHub", href: "https://github.com/Lutchdebarn/homelab" } satisfies Link,
};

export const projects: Entry[] = [
  {
    period: "2026",
    title: "Homelab sur Raspberry Pi",
    place: "Projet personnel",
    points: [
      "DNS filtrant (Pi-hole) chiffré en DNS over HTTPS, pour contourner le blocage du port 53 par le FAI",
      "Reverse proxy Caddy, certificat wildcard Let's Encrypt par challenge DNS-01",
      "Accès distant par VPN maillé Tailscale, aucun port ouvert sur la box",
      "Monitoring Uptime Kuma + dead man's switch externe, alertes testées par de vraies pannes",
      "Sauvegardes automatisées, configuration en cours de migration vers Ansible",
    ],
    tags: ["Linux", "Docker", "Ansible", "DNS", "TLS", "Tailscale"],
    link: { label: "Voir le repo", href: "https://github.com/Lutchdebarn/homelab" },
  },
  {
    period: "2026",
    title: "DevOps · ft_transcendence",
    place: "42 Lausanne, projet d'équipe",
    points: [
      "Conteneurisation de la stack (NestJS, PostgreSQL, React) avec Docker Compose et healthchecks",
      "Pipeline CI GitHub Actions : install, lint, build",
      "Reverse proxy nginx en HTTPS, génération des certificats TLS",
      "Monitoring Prometheus / Grafana (en cours)",
    ],
    tags: ["Docker Compose", "GitHub Actions", "nginx", "Prometheus", "Grafana"],
  },
  {
    period: "2026",
    title: "Infrastructure Docker · Inception",
    place: "42 Lausanne",
    points: [
      "8 services avec des images construites de zéro sur Alpine : nginx, WordPress (php-fpm), MariaDB, Redis, FTP, Adminer, site statique, sauvegardes",
      "nginx seul point d'entrée en HTTPS (TLS 1.2/1.3), reverse proxy FastCGI vers php-fpm",
      "Mots de passe en Docker secrets (invisibles dans docker inspect), healthchecks et ordre de démarrage",
      "Réseau bridge isolé, volumes persistants, conteneur de sauvegarde de la base",
    ],
    tags: ["Docker", "Docker Compose", "nginx", "MariaDB", "Redis", "Alpine"],
  },
  {
    period: "2026",
    title: "Réseau & CGI · webserv",
    place: "42 Lausanne, projet d'équipe",
    points: [
      "Serveur HTTP/1.1 non bloquant écrit de zéro en C++98, configurable comme nginx",
      "Boucle d'événements sur poll() et gestion du cycle de vie des connexions",
      "Intégration CGI : fork/exec, pipes non bloquants, erreur 502 en cas d'échec",
    ],
    tags: ["C++98", "HTTP/1.1", "poll()", "CGI"],
  },
  {
    period: "2025–26",
    title: "Autres projets 42",
    place: "42 Lausanne",
    points: [
      "minishell (shell type bash), pipex, philosophers (threads, mutex)",
      "push_swap (algorithme de tri), fract-ol (fractales avec MiniLibX)",
    ],
    tags: ["C", "Unix", "Threads"],
  },
];

export const experience: Entry[] = [
  {
    period: "2025",
    title: "Chargé de formation poker",
    place: "LeKoL, Lausanne",
    points: [
      "Conception de formations personnalisées",
      "Analyse des besoins clients et adaptation du contenu",
      "Suivi des clients après la formation",
    ],
  },
  {
    period: "2022–2024",
    title: "Aide en construction métallique",
    place: "T-Metal, Montreux",
    points: [
      "Travail en atelier et sur chantier",
      "Fabrication et pose d'ouvrages métalliques (portes, barrières, portails)",
      "Soudure, prise de cotes, débitage, meulage",
    ],
  },
  {
    period: "2017–2022",
    title: "Croupier, chef de table",
    place: "Casinos, Dinant (BE) & Montreux",
    points: [
      "Animation de jeux de table (black-jack, roulette, poker, dés)",
      "Surveillance des tables et conseil à la clientèle",
      "Comptages à l'ouverture et à la fermeture des tables",
    ],
  },
  {
    period: "2015–2016",
    title: "Technicien de comptoir",
    place: "TNT, Lyon",
    points: [
      "Saisie et suivi des flux logistiques via logiciel métier (TMS)",
      "Analyse et résolution de litiges, respect des procédures de traçabilité",
    ],
  },
];

export const education: Entry[] = [
  {
    period: "Depuis 2025",
    title: "Cursus développeur informatique (tronc commun)",
    place: "42 Lausanne",
    points: ["Tuteur et membre du bureau des étudiants"],
  },
  {
    period: "2017",
    title: "Diplôme de niveau IV de croupier",
    place: "Cerus Casino, Lyon",
    points: [],
  },
  {
    period: "2015",
    title: "Diplôme de niveau V de tuyauteur industriel",
    place: "AFPA, Lyon",
    points: [],
  },
];

export const skills: SkillGroup[] = [
  {
    name: "Systèmes & DevOps",
    items: ["Linux / Unix", "Docker, Docker Compose", "GitHub Actions (CI/CD)", "Git"],
    learning: ["Ansible", "Prometheus", "Grafana", "Vault"],
  },
  {
    name: "Réseau & web",
    items: ["TCP/IP, DNS, DHCP", "HTTP/1.1", "nginx, Caddy (reverse proxy, TLS)", "Tailscale / WireGuard"],
  },
  {
    name: "Langages",
    items: ["C", "C++98", "Bash / Shell", "YAML"],
    learning: ["TypeScript", "Python"],
  },
];

export const languages = [
  { name: "Français", level: "C2" },
  { name: "Anglais", level: "B1" },
];

export const extras = {
  permits: "Permis de travail B · Permis de conduire B",
  interests: ["CTF (Insomni'hack)", "Boxe", "Fitness", "Ski", "Poker"],
};
