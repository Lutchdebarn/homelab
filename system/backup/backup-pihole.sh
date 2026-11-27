#!/bin/bash
set -e
DEST=/home/lutch/backups
DATE=$(date +%F)
mkdir -p "$DEST"
cd "$DEST"
pihole-FTL --teleporter
tar czf "configs-extra_$DATE.tar.gz" /etc/dnscrypt-proxy /etc/systemd/system/dnscrypt-proxy.socket.d /etc/ssh/sshd_config.d
find "$DEST" -type f -mtime +30 -delete
chown -R lutch:lutch "$DEST"
