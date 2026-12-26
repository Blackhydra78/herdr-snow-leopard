import { div, svg, image, PathBuilder, Background } from "gpui-kit";
import { run, keys, openOverlay, closeOverlay, settings, shared, setShared, exec, appHome } from "herdr";

export const MOD = "snow-leopard";
export const IMG = `mods/${MOD}/img`;
export const FONT = "Lucida Grande";

/** Un dibujo propio, a color. */
export const pic = (name, w, h = w) => image(`${IMG}/${name}.svg`).flex_none().w(w).h(h);

/** Una capa que llena a su padre (relative) con un degradado; pts: contorno en %. */
export function shade(from, to, angle = 180, pts = [[0, 0], [100, 0], [100, 100], [0, 100]]) {
  let p = PathBuilder.fill().move_to(`${pts[0][0]}%`, `${pts[0][1]}%`);
  for (const [x, y] of pts.slice(1)) p = p.line_to(`${x}%`, `${y}%`);
  return window.paint_path(p.close().build(), Background.linear_gradient(angle, from, to)).absolute().top(0).left(0).size_full();
}

/** Los clics de un control no arrastran la ventana. */
export const own = (el) => el.on_mouse_down("left", (_e, cx) => cx.stop_propagation());

/** El ícono de un programa sobre una placa brillante, como los del Dock. */
export function programPic(p, size) {
  if (!p || p.shell || !p.icon) return pic("terminal", size);
  const g = size * 0.56;
  const glyph = p.tint ? svg(p.icon).w(g).h(g).text_color("#2a2a2e") : image(p.icon).w(g).h(g);
  return div().relative().flex_none().w(size).h(size).child(pic("placa", size))
    .child(div().absolute().top(0).left(0).size_full().flex().items_center().justify_center().child(glyph));
}

const SIGN = { ctrl: "⌃", alt: "⌥", shift: "⇧", cmd: "⌘" };
const NAMED = { enter: "↩", left: "←", right: "→", up: "↑", down: "↓", tab: "⇥" };
/** La tecla que hoy tiene una acción ("⇧⌘D"), leída de keys.json. */
export function shortcut(action) {
  const k = keys().find((x) => x.action === action && x.section === "global")?.keys;
  if (!k) return "";
  const parts = k.split("-").filter(Boolean);
  const key = k.endsWith("-") ? "-" : parts.pop();
  const mods = ["ctrl", "alt", "shift", "cmd"].filter((m) => parts.includes(m)).map((m) => SIGN[m]).join("");
  return mods + (NAMED[key] ?? key.toUpperCase());
}

export const ROW = 19;
export const SEP = 11;
export function openMenu(items, at) {
  const w = Math.max(...items.map((i) => (i.label ?? "").length * 7.4 + (i.key ? i.key.length * 11 + 26 : 0)));
  const h = items.reduce((n, i) => n + (i.sep ? SEP : ROW), 10);
  return openOverlay({ mod: MOD, kind: "popup", frame: "none", width: Math.min(420, Math.max(170, w + 48)), height: h, ...(at ? { at } : {}), props: { role: "menu", items } });
}

export function perform(act) {
  if (!act) return;
  if (act.run) run(act.run[0], act.run[1] ?? {});
  if (act.ask) ask(act.ask);
  if (act.saver) startSaver();
  if (act.sol) setShared("leopard.sol.req", { ...act.sol, t: Date.now() });
  if (typeof act.volumen === "number") exec("osascript", ["-e", `set volume output volume ${act.volumen} ${act.volumen ? "without" : "with"} output muted`]).then(() => setShared("leopard.leer", Date.now())).catch(() => {});
  if (act.open) exec("open", [act.open]).catch(() => {});
}

// La ventana del solitario: { id, min }, o null si está cerrada. Minimizada
// sigue abierta sin dibujar nada, así la partida no se pierde.
export const SOL = "leopard.sol";
export function solitario(que = "abrir") {
  const s = shared(SOL);
  if (que === "cerrar") {
    setShared(SOL, null);
    if (s) closeOverlay(s.id);
  } else if (s) setShared(SOL, { ...s, min: que === "min" });
  else if (que === "abrir") setShared(SOL, { id: openOverlay({ mod: MOD, kind: "window", frame: "none", key: "solitario", props: { role: "solitario" } }), min: false });
}

/** Pregunta antes de cerrar algo que tiene programas adentro. */
export function ask({ title, detail, yes, command }) {
  openOverlay({ mod: MOD, kind: "dialog", frame: "none", width: 420, height: 150, props: { role: "alert", title, detail, yes, command } });
}

/**
 * El salvapantallas: Flurry (flurry/, el motor original) a pantalla completa.
 * Si ese programa no está armado, las luces dibujadas de saver.js.
 */
const FLURRY = () => `${appHome()}/mods/${MOD}/flurry/flurry`;
export async function startSaver() {
  try {
    const r = await exec("sh", ["-c", '[ -x "$1" ] || exit 3; (pgrep -f "^$1" || exec "$1") >/dev/null 2>&1 &', "sh", FLURRY()], { timeout: 3000 });
    if (!r.code) return;
  } catch {}
  const old = shared("leopard.saver");
  if (old) closeOverlay(old);
  setShared("leopard.saver", openOverlay({ mod: MOD, kind: "dialog", modal: true, frame: "none", width: 1, height: 1, props: { role: "saver" } }));
}
/** Un agente te necesita: el salvapantallas se va solo. */
export const stopSaver = () => exec("pkill", ["-f", `^${FLURRY()}`]).catch(() => {});

export const zoom = () => Number(settings()?.zoom) || 1;
