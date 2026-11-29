#!/usr/bin/env bash
# Rulat în containerul debian:trixie (vezi .github/workflows/copii.yml).
set -uo pipefail
src="$(cd "$(dirname "$0")/.." && pwd)"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q >/dev/null
apt-get install -y -q cage chromium nodejs grim curl fonts-inter dbus ca-certificates wlr-randr >/dev/null
echo "::notice::$(chromium --version) | cage $(dpkg-query -W -f='${Version}' cage) | node $(node --version)"

# testele (server + jocuri)
(cd "$src/copii" && node --experimental-websocket --test test/*.test.mjs) || { echo "::error::testele au eșuat"; exit 1; }

# ACM OS în /opt/acm-os, contul copii, politicile Chromium
ln -sfn "$src" /opt/acm-os
id copii >/dev/null 2>&1 || useradd -m -u 2000 copii
mkdir -p /etc/chromium/policies/managed
cp "$src/system/files/etc/chromium/policies/managed/acm-copii.json" /etc/chromium/policies/managed/
chmod -R a+rX "$src"
chmod 755 "$src/system/bin/acm-copii-sesiune"
rt=/tmp/rt-copii && mkdir -p "$rt" && chown copii "$rt" && chmod 700 "$rt"
mkdir -p "$src/shots/copii" && chmod 777 "$src/shots" "$src/shots/copii"

# exact comanda din /etc/greetd/config.toml, plus ecran fără monitor și portul de depanare
runuser -u copii -- env XDG_RUNTIME_DIR="$rt" HOME=/home/copii \
  WLR_BACKENDS=headless WLR_LIBINPUT_NO_DEVICES=1 WLR_HEADLESS_OUTPUTS=1 \
  WLR_RENDERER=pixman WLR_NO_HARDWARE_CURSORS=1 XDG_SESSION_TYPE=wayland \
  ACM_CHROMIUM_EXTRA="--no-sandbox --remote-debugging-port=9222" \
  dbus-run-session -- cage -s -- /opt/acm-os/system/bin/acm-copii-sesiune > /tmp/cage.log 2>&1 &
sleep 5
# ecranul fără monitor primește rezoluția MacBook-ului
runuser -u copii -- env XDG_RUNTIME_DIR="$rt" WAYLAND_DISPLAY=wayland-0 wlr-randr --output HEADLESS-1 --custom-mode 1280x800 || echo "::warning::rezoluția nu s-a schimbat"

runuser -u copii -- env XDG_RUNTIME_DIR="$rt" WAYLAND_DISPLAY=wayland-0 HOME=/home/copii \
  node --experimental-websocket "$src/ci/copii-proba.mjs" "$src/shots/copii"
rc=$?
echo "::notice::proba s-a terminat cu codul $rc"
tail -n 30 /tmp/cage.log | sed 's/^/cage: /'
tail -n 40 /home/copii/.cache/acm-copii-chromium.log 2>/dev/null | sed 's/^/chromium: /'
tail -n 20 /home/copii/.cache/acm-copii-server.log 2>/dev/null | sed 's/^/server: /'
exit $rc
