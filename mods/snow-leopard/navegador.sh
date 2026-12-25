#!/bin/sh
# El navegador del Dock: chrome-pane mostrando un Chrome aparte, escondido y con
# sus propios datos. No toca el Chrome de siempre ni sus sesiones.
# Cuando se cierra la última ventana, ese Chrome también se cierra (las sesiones quedan).
DATOS="$HOME/Library/Application Support/Herdr Navegador"
CP="$HOME/.local/share/chrome-pane/bin/chrome-pane"
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH" CHROME_PANE_USER_DATA_DIR="$DATOS"
VIVOS="$DATOS/ventanas"
umask 077
mkdir -p "$VIVOS"

# El proceso principal de ese Chrome (los demás llevan --type=).
principal() { ps -axo pid=,command= | awk -v d="--user-data-dir=$DATOS" 'index($0, d) && !index($0, "--type=") && index($0, "/MacOS/Google Chrome") {print $1; exit}'; }
otras() {
  for f in "$VIVOS"/*; do
    [ -e "$f" ] || continue
    p=$(basename "$f"); [ "$p" = "$$" ] && continue
    if ps -p "$p" -o command= 2>/dev/null | grep -q navegador.sh; then return 0; else rm -f "$f"; fi
  done
  return 1
}
fin() {
  trap - EXIT HUP INT TERM
  rm -f "$VIVOS/$$"
  if ! otras; then
    "$CP" stop >/dev/null 2>&1
    p=$(principal); [ -n "$p" ] && kill "$p" 2>/dev/null
  fi
  # La pestaña del navegador se va con él, salvo que tenga otra terminal al lado.
  t=$(hc get "$HC_TERMINAL_ID" --json 2>/dev/null | node -pe 'JSON.parse(require("fs").readFileSync(0, "utf8")).labels["herdr.tab"]' 2>/dev/null)
  n=$(hc ls --json --label "herdr.tab=$t" 2>/dev/null | node -pe 'JSON.parse(require("fs").readFileSync(0, "utf8")).terminals.length' 2>/dev/null)
  [ "$n" = 1 ] || t=
  [ -n "$t" ] && herdr-app do tab.close "{\"id\":\"$t\",\"confirmed\":true}" >/dev/null 2>&1
  exit 0
}
trap fin EXIT HUP INT TERM
: > "$VIVOS/$$"

if [ -z "$(principal)" ]; then
  rm -f "$DATOS/DevToolsActivePort"
  open -gjna "Google Chrome" --args --user-data-dir="$DATOS" --remote-debugging-port=0 \
    --no-first-run --no-default-browser-check --disable-backgrounding-occluded-windows \
    --disable-renderer-backgrounding about:blank
fi
i=0
until [ -s "$DATOS/DevToolsActivePort" ]; do
  i=$((i + 1)); [ $i -gt 100 ] && { echo "Chrome no arrancó, probá de nuevo. / Chrome did not start, try again."; sleep 20; exit 1; }
  sleep 0.1
done
"$CP" view "${1:-https://www.google.com}"
