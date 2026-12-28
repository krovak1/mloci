#!/usr/bin/env bash
# Všechno jedním příkazem: namluví nové repliky, nahraje hru na GitHub a vydá verzi. GitHub pak sestaví rpm, deb a exe.
#   ./nahraj-na-git.sh          číslo verze si zvýší samo
#   ./nahraj-na-git.sh 1.1.0    s vlastním číslem verze
set -euo pipefail
cd "$(dirname "$0")"
REPO=krovak1/mloci; URL="https://github.com/$REPO.git"; VERZE="${1:-}"
command -v git >/dev/null || { echo "Chybí git. Fedora: sudo dnf install git"; exit 1; }
[ -z "$VERZE" ] || [[ "$VERZE" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || { echo "Verze musí vypadat jako 1.0.1"; exit 1; }
if [ ! -d .git ]; then
  git init -q -b main; git remote add origin "$URL"
  if ! git ls-remote origin >/dev/null 2>&1; then
    command -v gh >/dev/null && gh auth status >/dev/null 2>&1 || { echo "Založ na GitHubu prázdný repozitář mloci (https://github.com/new) a spusť skript znovu."; rm -rf .git; exit 1; }
    gh repo create "$REPO" --public --description "Mloci: Válka po sto letech, realtimová strategie" >/dev/null
  fi
  if git fetch -q origin main 2>/dev/null; then git reset -q --mixed origin/main; git branch -q -u origin/main; fi
fi
if [ -z "${BEZ_DABINGU:-}" ]; then ./dabing.sh || echo "Dabing se nenamluvil celý. Doplní ho GitHub při sestavení, nebo zkus později ./dabing.sh"; fi
vydana() { git ls-remote --exit-code --tags origin "refs/tags/v$1" >/dev/null 2>&1; }
TED=$(sed -n -E 's/^ *"version": "([^"]+)".*/\1/p' electron/package.json | head -1)
if [ -z "$VERZE" ]; then VERZE=$TED; while vydana "$VERZE"; do VERZE="${VERZE%.*}.$(( ${VERZE##*.} + 1 ))"; done
elif vydana "$VERZE"; then echo "Verze $VERZE už je vydaná, dej vyšší číslo."; exit 1; fi
sed -i -E "0,/\"version\": \"[^\"]+\"/s//\"version\": \"$VERZE\"/" electron/package.json
echo "export const VERZE = '$VERZE';" > js/verze.js
git add -A
git diff --cached --quiet || git commit -q -m "Verze $VERZE"
if git ls-remote --exit-code origin main >/dev/null 2>&1; then git pull -q --rebase -X theirs origin main; fi
git push -u origin main
git tag -f "v$VERZE" >/dev/null; git push origin "v$VERZE"
echo "Verze $VERZE odeslána. Sestavení: https://github.com/$REPO/actions"
STRANKA="https://github.com/$REPO/releases/tag/v$VERZE"
command -v gh >/dev/null && gh auth status >/dev/null 2>&1 || { echo "Balíčky tu budou asi za 10 minut: $STRANKA"; exit 0; }
for _ in $(seq 80); do if gh release view "v$VERZE" -R "$REPO" >/dev/null 2>&1; then echo "Hotovo: $STRANKA"; xdg-open "$STRANKA" >/dev/null 2>&1 || true; exit 0; fi; printf '.'; sleep 15; done
echo; echo "Balíčky se zatím neobjevily, podívej se na https://github.com/$REPO/actions"; exit 1
