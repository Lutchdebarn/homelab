<p align="center">
  <b>🇬🇧 English</b> · <a href="README.fr.md">🇫🇷 Français</a>
</p>

# 🏠 Homelab — Raspberry Pi

A small home server on a **Raspberry Pi 3 B+**: network-wide ad blocking, encrypted DNS, remote access over VPN, HTTPS services behind a reverse proxy, and monitoring with alerts on my phone.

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
        PH[Pi-hole<br/>DNS + ad blocking]
        DC[dnscrypt-proxy<br/>127.0.0.1:5053]
        subgraph Docker
            C[Caddy<br/>:80 / :443]
            K[Uptime Kuma]
        end
        PH --> DC
        C -- pihole.home.* --> PH
        C -- kuma.home.* --> K
        K -. monitors .-> PH
    end

    DC == DNS over HTTPS ==> CF[(Cloudflare 1.1.1.1)]
    C -. DNS-01 challenge .-> LE[(Let's Encrypt)]
    K -- alerts --> N[(ntfy)]
    Pi -- ping every 5 min --> HC[(healthchecks.io)]
    HC -- alert on silence --> N
    N --> Phone
```

## Stack

| Role | Tool |
|---|---|
| OS | Raspberry Pi OS Lite 64-bit (Debian 13) |
| DNS & ad blocking | [Pi-hole](https://pi-hole.net) v6 |
| Encrypted DNS (DoH) | [dnscrypt-proxy](https://github.com/DNSCrypt/dnscrypt-proxy) → Cloudflare |
| Mesh VPN | [Tailscale](https://tailscale.com) (WireGuard) |
| Reverse proxy + TLS | [Caddy](https://caddyserver.com) + `caddy-dns/cloudflare` module |
| Monitoring | [Uptime Kuma](https://github.com/louislam/uptime-kuma) + [healthchecks.io](https://healthchecks.io) |
| Notifications | [ntfy](https://ntfy.sh) |
| Containers | Docker + Docker Compose |
| Backups | Bash script + cron (Pi) → rsync + launchd (Mac) |

## Features

- 🚫 **Ad and tracker blocking** at the DNS level for all my devices.
- 🔒 **Encrypted DNS**: Pi-hole only talks to the outside world over DNS over HTTPS.
- 🌍 **Anywhere**: through Tailscale, filtering and services also work on 4G/5G or another Wi-Fi.
- 🔐 **Valid HTTPS** on `*.home.debarnotlucas.com` (Let's Encrypt wildcard certificate), with no port opened on the router.
- 📊 **Monitoring and alerts**: Uptime Kuma watches the services, and an external dead man's switch warns me if the Pi itself goes down.
- 💾 **Automatic weekly backups**, copied off the Pi.

## Repository layout

```
.
├── compose.yaml              # Caddy + Uptime Kuma
├── caddy/
│   ├── Dockerfile            # caddy:2 + Cloudflare DNS module
│   └── Caddyfile             # host-based routing, TLS via DNS-01
├── system/                   # Pi configs outside Docker
│   ├── backup/               # backup script + cron job
│   ├── dnscrypt-proxy/       # port 5053 + changed settings
│   ├── monitoring/           # healthchecks.io ping (cron)
│   └── ssh/                  # key-only authentication
└── mac/
    └── com.homelab.pihole-backup.plist   # pulls backups (launchd)
```

## Running the stack

```bash
cp .env.example .env    # then add a Cloudflare "Edit zone DNS" token
chmod 600 .env
docker compose up -d --build
```

## Design decisions and problems solved

**The ISP blocks outbound DNS.** Queries to `1.1.1.1:53` and `9.9.9.9:53` timed out while `ping` worked: only the ISP's own resolvers answered. Fix: **DNS over HTTPS** on port 443 with dnscrypt-proxy. The ISP resolver is now only used for *bootstrapping* (finding Cloudflare's IP at startup).

**Locked-down router.** The router doesn't allow changing the DNS server handed out by DHCP. I chose to set DNS **per device** (then through Tailscale) instead of making Pi-hole the DHCP server: otherwise a Pi failure would cut the whole household off the internet (*single point of failure*).

**ACME DNS-01 challenge with port 53 blocked.** Caddy normally checks that the TXT record has propagated by querying the authoritative nameservers on port 53, which is blocked. The check is disabled (`propagation_timeout -1`) in favour of a fixed wait (`propagation_delay 30s`).

**Wildcard certificate.** A single certificate for `*.home.debarnotlucas.com`, so service names don't show up in public *Certificate Transparency* logs.

**A single entry point.** Only Caddy publishes ports (80/443). Uptime Kuma is only reachable inside the Docker network, and Pi-hole (outside Docker, port 8080) is reached through `host.docker.internal`.

**Local names.** Pi-hole resolves `*.home.debarnotlucas.com` to the Pi (`address=/home.debarnotlucas.com/<ip>` in dnsmasq). These names don't exist in public DNS. Away from home, the Pi advertises a Tailscale `/32` route to its own LAN IP (least privilege: not the whole subnet).

**Who watches the watcher?** Uptime Kuma runs on the Pi: if the Pi dies, Kuma dies with it. An external dead man's switch (healthchecks.io) expects a ping every 5 minutes and alerts on silence. The Pi resolves its own names through the ISP's DNS, so alerts still go out when Pi-hole is down. Every alert was tested by causing a real outage.

## Security

- SSH: **ed25519 key only**, passwords disabled.
- No port opened or forwarded on the router: remote access goes through Tailscale.
- Cloudflare token scoped to **DNS of a single zone**, stored in `.env` (`chmod 600`, git-ignored).
- The repo is pushed from the Pi with a **deploy key** that can only access this repo.
- Secrets live in a password manager.

## Backups

- **Pi**: `system/backup/backup-pihole.sh`, run every Sunday at 3 AM by cron. It creates the Pi-hole export (*Teleporter*) plus an archive of the configs, and keeps 30 days of history.
- **Mac**: a launchd agent runs `rsync` every day at noon (or on wake) to copy the backups off the Pi.

## Roadmap

- [x] Uptime Kuma monitors + phone notifications
- [x] External alert if the Pi goes down
- [ ] Ansible to rebuild the Pi from scratch
- [ ] Second Pi-hole for redundancy
