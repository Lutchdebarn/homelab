<p align="center">
  <a href="README.md">🇬🇧 English</a> · <b>🇫🇷 Français</b>
</p>

# 🏠 Homelab — Raspberry Pi

Un petit serveur à la maison sur un **Raspberry Pi 3 B+** : bloqueur de pubs pour tout le réseau, DNS chiffré, accès à distance par VPN, services en HTTPS derrière un reverse proxy, et monitoring avec alertes sur le téléphone.

## Architecture

```mermaid
flowchart TD
    subgraph Clients
        Mac[💻 Mac]
        Phone[📱 iPhone / iPad]
    end

    Mac -- Wi-Fi / Tailscale --> PH
    Phone -- Wi-Fi / Tailscale 5G --> PH

    subgraph Pi[Raspberry Pi 3 B+ · Debian 13]
        PH[Pi-hole<br/>DNS + blocage pubs]
        DC[dnscrypt-proxy<br/>127.0.0.1:5053]
        subgraph Docker
            C[Caddy<br/>:80 / :443]
            K[Uptime Kuma]
        end
        PH --> DC
        C -- pihole.home.* --> PH
        C -- kuma.home.* --> K
        K -. surveille .-> PH
    end

    DC == DNS over HTTPS ==> CF[(Cloudflare 1.1.1.1)]
    C -. challenge DNS-01 .-> LE[(Let's Encrypt)]
    K -- alertes --> N[(ntfy)]
    Pi -- ping toutes les 5 min --> HC[(healthchecks.io)]
    HC -- alerte si silence --> N
    N --> Phone
```

## Stack

| Rôle | Outil |
|---|---|
| OS | Raspberry Pi OS Lite 64-bit (Debian 13) |
| DNS & blocage de pubs | [Pi-hole](https://pi-hole.net) v6 |
| DNS chiffré (DoH) | [dnscrypt-proxy](https://github.com/DNSCrypt/dnscrypt-proxy) → Cloudflare |
| VPN maillé | [Tailscale](https://tailscale.com) (WireGuard) |
| Reverse proxy + TLS | [Caddy](https://caddyserver.com) + module `caddy-dns/cloudflare` |
| Monitoring | [Uptime Kuma](https://github.com/louislam/uptime-kuma) + [healthchecks.io](https://healthchecks.io) |
| Notifications | [ntfy](https://ntfy.sh) |
| Conteneurs | Docker + Docker Compose |
| Sauvegardes | Script bash + cron (Pi) → rsync + launchd (Mac) |

## Fonctionnalités

- 🚫 **Blocage des pubs et traqueurs** au niveau DNS pour tous mes appareils.
- 🔒 **DNS chiffré** : Pi-hole ne parle à l'extérieur qu'en DNS over HTTPS.
- 🌍 **Partout** : via Tailscale, le filtrage et les services marchent aussi en 4G/5G ou sur un autre Wi-Fi.
- 🔐 **HTTPS valide** sur `*.home.debarnotlucas.com` (certificat wildcard Let's Encrypt), sans ouvrir aucun port sur la box.
- 📊 **Monitoring et alertes** : Uptime Kuma surveille les services, et un *dead man's switch* externe prévient si le Pi lui-même tombe.
- 💾 **Sauvegardes automatiques** hebdomadaires, rapatriées hors du Pi.

## Organisation du repo

```
.
├── compose.yaml              # Caddy + Uptime Kuma
├── caddy/
│   ├── Dockerfile            # caddy:2 + module DNS Cloudflare
│   └── Caddyfile             # routage par nom d'hôte, TLS par DNS-01
├── system/                   # configs du Pi hors Docker
│   ├── backup/               # script de sauvegarde + tâche cron
│   ├── dnscrypt-proxy/       # port 5053 + réglages modifiés
│   ├── monitoring/           # ping healthchecks.io (cron)
│   └── ssh/                  # authentification par clé uniquement
└── mac/
    └── com.homelab.pihole-backup.plist   # récupération des sauvegardes (launchd)
```

## Lancer la stack

```bash
cp .env.example .env    # puis y mettre un token Cloudflare "Edit zone DNS"
chmod 600 .env
docker compose up -d --build
```

## Choix techniques et problèmes rencontrés

**Le FAI bloque le DNS vers l'extérieur.** Les requêtes vers `1.1.1.1:53` et `9.9.9.9:53` partaient en timeout alors que le `ping` passait : seul le DNS de l'opérateur répondait. Solution : **DNS over HTTPS** sur le port 443 avec dnscrypt-proxy. Le DNS de l'opérateur ne sert plus qu'au *bootstrap* (trouver l'IP de Cloudflare au démarrage).

**Box verrouillée.** Impossible de changer le DNS distribué par le DHCP de la box. J'ai préféré configurer le DNS **par appareil** (puis via Tailscale) plutôt que de faire de Pi-hole le serveur DHCP : sinon une panne du Pi coupait Internet à tout le foyer (*single point of failure*).

**Challenge ACME DNS-01 et port 53 bloqué.** Caddy vérifie normalement la propagation de l'enregistrement TXT en interrogeant les serveurs DNS faisant autorité sur le port 53, qui est bloqué. La vérification est désactivée (`propagation_timeout -1`) au profit d'une attente fixe (`propagation_delay 30s`).

**Certificat wildcard.** Un seul certificat pour `*.home.debarnotlucas.com` : les noms des services n'apparaissent pas dans les logs publics *Certificate Transparency*.

**Une seule porte d'entrée.** Seul Caddy publie des ports (80/443). Uptime Kuma n'est joignable que dans le réseau Docker, et Pi-hole (hors Docker, port 8080) est joint via `host.docker.internal`.

**Noms locaux.** Pi-hole résout `*.home.debarnotlucas.com` vers le Pi (`address=/home.debarnotlucas.com/<ip>` dans dnsmasq). Ces noms n'existent pas dans le DNS public. Hors de la maison, le Pi annonce une route Tailscale `/32` vers sa propre IP locale (moindre privilège : pas tout le sous-réseau).

**Qui surveille le surveillant ?** Uptime Kuma tourne sur le Pi : si le Pi tombe, Kuma tombe avec lui. Un *dead man's switch* externe (healthchecks.io) attend un ping toutes les 5 minutes et alerte en cas de silence. Le Pi résout ses propres noms via le DNS de l'opérateur, donc les alertes partent même quand Pi-hole est en panne. Chaque alerte a été testée en provoquant une vraie panne.

## Sécurité

- SSH : **clé ed25519 uniquement**, mots de passe désactivés.
- Aucun port ouvert ni redirigé sur la box : l'accès distant passe par Tailscale.
- Token Cloudflare limité au **DNS d'une seule zone**, stocké dans `.env` (`chmod 600`, ignoré par git).
- Le repo est poussé depuis le Pi avec une **deploy key** qui n'a accès qu'à ce repo.
- Secrets dans un gestionnaire de mots de passe.

## Sauvegardes

- **Pi** : `system/backup/backup-pihole.sh`, lancé chaque dimanche à 3 h par cron. Il crée l'export Pi-hole (*Teleporter*) et une archive des configs, et garde 30 jours d'historique.
- **Mac** : un agent launchd lance `rsync` chaque jour à midi (ou au réveil) pour copier les sauvegardes hors du Pi.

## Pistes

- [x] Monitors Uptime Kuma + notifications sur le téléphone
- [x] Alerte externe si le Pi tombe
- [ ] Ansible pour reconstruire le Pi depuis zéro
- [ ] Second Pi-hole pour la redondance
