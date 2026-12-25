// El Dock: accesos, los espacios como carpetas y las pestañas como ventanas,
// con lupa al pasar el mouse, reflejo y la lucecita de "abierto". También mira
// cada 20 s si hace rato que nadie toca la compu, para el salvapantallas.
import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, panes, agents, run, exec, shared, nextCommand, knownAgents, checking, layoutOptions, layout, setShared, openOverlay, appHome, home, window as appWindow } from "herdr";
import { MOD, FONT, pic, shade, own, programPic, openMenu, startSaver, stopSaver } from "./kit.js";
import { t as tr } from "./idioma.js";

// Lo minimizado: { pestaña: imagen }. Con una sola pestaña no hay otra que
// mostrar, así que se muestra el escritorio (la pila "escritorio" del diseño).
const CLAVE = "leopard.min";
const ESCRITORIO = "escritorio";
const DATOS = `data/${MOD}`;
function vacio(n = layout()) {
  if (n?.id === ESCRITORIO) return n.active === "vacio";
  return (n?.children ?? []).some((c) => vacio(c));
}

// El navegador es un Chrome aparte (navegador.sh), no el de siempre.
const NAVEGADOR = () => ({ name: tr("Navegador"), argv: [`${appHome()}/mods/${MOD}/navegador.sh`] });

const BADGE = { blocked: "globo-rojo", done: "globo-verde", working: "globo-azul" };

export default class Dock {
  init(cx) {
    this.cx = cx;
    this.over = -1;
    this.agents = [];
    if (checking()) return;
    cx.spawn(async (cx) => {
      try {
        this.agents = (await knownAgents()).filter((a) => a.installed && ["claude", "codex"].includes(a.key));
      } catch {}
      cx.notify();
    });
    cx.spawn(async () => {
      for (;;) {
        const c = await nextCommand();
        if (c === "saver") startSaver();
        if (c === "minimizar") await this.minimizar().catch(() => {});
        if (c === "restaurar") this.mostrar(spaces().find((x) => x.active)?.tabs.find((t) => t.active)?.id);
      }
    });
    cx.timer.every(20000, (cx) => cx.spawn(async () => { this.limpiar(); await this.idle(); }));
  }

  activa() {
    return spaces().find((x) => x.active)?.tabs.find((t) => t.active) ?? null;
  }

  /** La ventana entra o sale por su ícono: `then` es lo que cambia de verdad. */
  genio(id, img, dir, then) {
    const lugar = this.lugares?.[id];
    if (!img || !lugar) return run(then[0], then[1]);
    openOverlay({ mod: MOD, kind: "window", frame: "none", at: { x: 0, y: 0 }, width: 1, height: 1, props: { role: "genio", img, dir, then, ...lugar } });
  }

  async minimizar() {
    const t = this.activa();
    if (!t || vacio() || Date.now() - (this.ultimo ?? 0) < 900) return;
    this.ultimo = Date.now();
    const otras = spaces().find((x) => x.active).tabs.some((x) => x.id !== t.id && !x.settled);
    const then = otras ? ["tab.settle", { id: t.id }] : ["layout.select", { stack: ESCRITORIO, child: "vacio" }];
    // La imagen de la ventana, privada y chica; se borra al volver.
    const min = { ...(shared(CLAVE) ?? {}) };
    let img = `${DATOS}/g${Date.now()}.png`;
    try {
      const r = await exec("sh", ["-c", 'umask 077; mkdir -p "$1" && herdr-app shot "$2" >/dev/null && sips -Z 1200 "$2" >/dev/null', "sh", `${appHome()}/${DATOS}`, `${appHome()}/${img}`], { timeout: 3000 });
      if (r.code) img = null;
    } catch { img = null; }
    this.borrar(min[t.id]);
    min[t.id] = img;
    setShared(CLAVE, min);
    this.genio(t.id, img, "entra", then);
  }

  /** Las imágenes de lo que ya no está minimizado (cerrado, o traído por otro lado) se borran. */
  limpiar() {
    const min = shared(CLAVE) ?? {};
    const siguen = new Set(spaces().flatMap((s) => s.tabs).filter((t) => t.settled).map((t) => t.id));
    if (vacio()) siguen.add(this.activa()?.id);
    const viejas = Object.keys(min).filter((id) => !siguen.has(id));
    if (!viejas.length || Date.now() - (this.ultimo ?? 0) < 5000) return;
    viejas.forEach((id) => this.borrar(min[id]));
    setShared(CLAVE, Object.fromEntries(Object.entries(min).filter(([id]) => siguen.has(id))));
  }

  borrar(img) {
    if (img) exec("rm", ["-f", `${appHome()}/${img}`]).catch(() => {});
  }

  /** Clic en una ventana del Dock: vuelve de donde esté. */
  mostrar(id) {
    const t = this.activa();
    const min = { ...(shared(CLAVE) ?? {}) };
    const img = min[id];
    const enEscritorio = vacio();
    if (!id || Date.now() - (this.ultimo ?? 0) < 900) return;
    if (enEscritorio && t?.id !== id) {
      run("layout.select", { stack: ESCRITORIO, child: "main" });
      run("tab.select", { id });
      if (t) run("tab.settle", { id: t.id });
    } else {
      this.ultimo = Date.now();
      const guardada = enEscritorio || spaces().some((s) => s.tabs.some((x) => x.id === id && x.settled));
      this.genio(id, guardada ? img : null, "sale", enEscritorio ? ["layout.select", { stack: ESCRITORIO, child: "main" }] : ["tab.select", { id }]);
    }
    if (img) {
      delete min[id];
      setShared(CLAVE, min);
      this.cx.timer.after(3000, () => this.borrar(img));
    }
  }

  /** Si ya hay un navegador abierto en este espacio, lo muestra; si no, abre uno. Sin chrome-pane, el de la Mac. */
  async navegador() {
    const hay = await exec("test", ["-x", `${home()}/.local/share/chrome-pane/bin/chrome-pane`]).then((r) => r.code === 0, () => false);
    if (!hay) return void exec("open", ["https://www.google.com"]).catch(() => {});
    const id = spaces().find((x) => x.active)?.tabs.find((t) => t.name === tr("Navegador") || panes().some((p) => p.tab === t.id && p.program?.name === "Chrome"))?.id;
    if (!id) return run("tab.new", NAVEGADOR());
    if (id !== this.activa()?.id || vacio()) this.mostrar(id);
  }

  async idle() {
    const min = Number(layoutOptions().salvapantallas);
    const w = appWindow();
    if (!min || !w?.visible || !w.active || shared("leopard.saver") || agents().some((a) => a.status === "blocked")) return;
    try {
      const r = await exec("sh", ["-c", "/usr/sbin/ioreg -c IOHIDSystem -d 4 | awk '/HIDIdleTime/ {print int($NF/1000000000); exit}'"]);
      if (Number(r.stdout.trim()) >= min * 60) startSaver();
    } catch {}
  }

  render(cx) {
    const all = spaces();
    const piden = agents().some((a) => a.status === "blocked");
    if (piden && !this.piden && !checking()) stopSaver();
    this.piden = piden;
    // Si con el escritorio a la vista se abre o elige otra pestaña, vuelve la ventana.
    const escondida = vacio();
    const activa = this.activa()?.id;
    if (escondida && this.vista && activa && activa !== this.vista) cx.spawn(async () => run("layout.select", { stack: ESCRITORIO, child: "main" }));
    this.vista = activa;
    const s = all.find((x) => x.active);
    const lead = (id) => { const l = panes().filter((p) => p.tab === id); return l.find((p) => p.program?.agent) ?? l.find((p) => p.focused) ?? l[0]; };
    const items = [
      { id: "inicio", tip: tr("Buscar en Herdr"), art: "inicio", go: () => run("app.palette") },
      { id: "term", tip: tr("Terminal nueva"), art: "terminal", go: () => run("tab.new", {}) },
      ...this.agents.map((a) => ({ id: a.key, tip: tr("{} nuevo", a.name), prog: a, go: () => run("tab.new", { argv: a.run }) })),
      { id: "web", tip: tr("Navegador"), art: "web", go: () => this.navegador(),
        menu: () => [
          { label: tr("Ventana nueva"), act: { run: ["tab.new", NAVEGADOR()] } },
          { label: tr("Abrir el Chrome de siempre"), act: { open: "/Applications/Google Chrome.app" } },
        ] },
      { id: "ajustes", tip: tr("Preferencias"), art: "ajustes", go: () => run("app.settings", {}) },
      { sep: true },
      ...all.map((x) => ({
        id: `s-${x.id}`, tip: x.name, art: "carpeta", lit: x.active, status: x.status, go: () => run("space.select", { id: x.id }),
        menu: () => [
          { label: tr("Abrir"), act: { run: ["space.select", { id: x.id }] } },
          { label: tr("Nueva pestaña acá"), act: { run: ["tab.new", { space: x.id }] } },
          { sep: true },
          { label: tr("Cambiar nombre…"), act: { run: ["space.rename", { id: x.id }] } },
        ],
      })),
      { sep: true },
      ...(s?.tabs ?? []).map((t) => ({
        id: `t-${t.id}`, tip: t.name, prog: lead(t.id)?.program ?? null, win: true, lit: t.active && !t.settled && !escondida, faded: t.settled || (t.active && escondida), status: t.status, go: () => this.mostrar(t.id),
        menu: () => [
          { label: tr("Mostrar"), act: { run: t.active ? [`${MOD}.restaurar`] : ["tab.select", { id: t.id }] } },
          { label: tr("Cambiar nombre…"), act: { run: ["tab.rename", { id: t.id }] } },
          { sep: true },
          { label: tr("Cerrar…"), act: { ask: { title: tr("¿Cerrar la pestaña “{}”?", t.name), detail: tr("Se terminan los programas que estén corriendo adentro."), yes: tr("Cerrar"), command: ["tab.close", { id: t.id, confirmed: true }] } } },
        ],
      })),
      { id: "papelera", tip: tr("Papelera"), art: "papelera", go: () => exec("open", [`${home()}/.Trash`]).catch(() => {}) },
    ];
    // Con muchas cosas abiertas, los íconos se achican para entrar.
    const n = items.length;
    const base = n > 26 ? 30 : n > 19 ? 38 : 46;
    // Dónde queda cada ventana, desde el centro: ahí apunta el efecto genio.
    const anchos = items.map((it) => (it.sep ? 15 : base));
    const total = anchos.reduce((a, b) => a + b, 0) + 5 * (n - 1);
    this.lugares = {};
    items.reduce((x, it, i) => {
      if (it.win) this.lugares[it.id.slice(2)] = { dx: x + base / 2 - total / 2, ancho: base };
      return x + anchos[i] + 5;
    }, 0);
    const cells = items.map((it, i) => {
      // La línea punteada del estante, más ancha cuanto más cerca.
      if (it.sep) return div().flex_none().w(15).h(27).mb(3).flex().flex_col().justify_between().items_center().py(3)
        .children([5, 7, 9, 11].map((w) => div().w(w).h(3).bg("#ffffffd0")));
      const far = this.over < 0 ? 9 : Math.abs(this.over - i);
      const size = Math.round(base * (far === 0 ? 1.32 : far === 1 ? 1.15 : 1));
      const art = it.art ?? (it.prog && !it.prog.shell && it.prog.icon ? null : it.win ? "ventana" : "terminal");
      return own(div().id(`d-${it.id}`).relative().flex_none().w(size).h(92).flex().flex_col().justify_end().items_center().pb(12)
        .on_hover((h, cx) => { this.over = h ? i : this.over === i ? -1 : this.over; cx.notify(); })
        .on_click(() => it.go())
        .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); if (it.menu) openMenu(it.menu()); }))
        .child(div().relative().flex_none().w(size).h(size).opacity(it.faded ? 0.6 : 1)
          .when(it.status === "blocked", (el) => el.loop("opacity", { from: 0.45, to: 1, period: 700 }))
          .child(art ? pic(art, size) : programPic(it.prog, size))
          .when(Boolean(BADGE[it.status]), (el) => el.child(div().absolute().top(-2).right(-3).child(pic(BADGE[it.status], 15)))))
        .child(div().absolute().left(0).bottom(12 - size).child(pic(`${art ?? "placa"}-r`, size)))
        .when(Boolean(it.lit), (el) => el.child(div().absolute().bottom(0).left(size / 2 - 9).child(pic("luz", 18, 9))))
        .when(far === 0, (el) => el.child(h_flex().absolute().left(-90).right(-90).bottom(size + 13).justify_center()
          .child(div().max_w(180).truncate().px(9).py(1).rounded(9).bg("#000000b8").text_color("#ffffff").text_size(12).child(it.tip))));
    });
    return h_flex().id("dock").size_full().justify_center().items_end().overflow_hidden().font_family(FONT)
      // Las luces del salvapantallas, cargadas de antemano para que no arranque en negro.
      .child(div().absolute().top(0).left(0).opacity(0).children([1, 2, 3, 4, 5, 6].map((i) => pic(`o${i}`, 2))))
      .child(h_flex().relative().flex_none().h_full().items_end().px(26).gap(5)
        .child(div().absolute().left(0).right(0).bottom(3).h(27)
          .child(shade("#ffffff50", "#e4e8f0b0", 180, [[2.2, 0], [97.8, 0], [100, 100], [0, 100]]))
          .child(div().absolute().bottom(-2).left(0).w_full().h(2).bg("#ffffffc0")))
        .children(cells));
  }
}
