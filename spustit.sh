#!/usr/bin/env bash
# Spustí hru v prohlížeči. S Node.js funguje i hra po síti. Ukončení: Ctrl+C
cd "$(dirname "$0")" || exit 1
PORT="${1:-27960}"
otevri() { ( sleep 1.2; xdg-open "http://127.0.0.1:$PORT/" >/dev/null 2>&1 || true ) & }
if command -v node >/dev/null; then
  while (exec 3<>"/dev/tcp/127.0.0.1/$PORT") 2>/dev/null; do PORT=$((PORT+1)); done
  otevri; exec node server/lan.js "$PORT"
fi
command -v python3 >/dev/null || { echo "Chybí Node.js i Python. Fedora: sudo dnf install nodejs"; exit 1; }
echo "Bez Node.js nejde hra po síti (sudo dnf install nodejs), kampaň a bitvy ano."
while python3 -c "import socket,sys;s=socket.socket();sys.exit(0 if s.connect_ex(('127.0.0.1',$PORT))==0 else 1)"; do PORT=$((PORT+1)); done
otevri; exec python3 -m http.server "$PORT" --bind 127.0.0.1
