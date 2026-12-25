// La barra de menú: la huella, el programa que está al frente, los menús, y a
// la derecha los agentes, el Wi-Fi, el volumen, la batería, el reloj y la lupa.
// Lo de la Mac se lee cada 30 s con herramientas del sistema; lo que no se pudo
// leer no se dibuja.
import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, panes, agents, layouts, run, exec, shared, checking, window as appWindow } from "herdr";
import { FONT, IMG, MOD, pic, own, programPic, openMenu, shortcut } from "./kit.js";
import { t as tr } from "./idioma.js";

const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const BADGE = { blocked: "globo-rojo", done: "globo-verde", working: "globo-azul" };
const ESTADO = { blocked: "te necesita", done: "terminó", working: "trabajando", idle: "en espera" };
const LEER = `pmset -g batt; echo ==
d=$(networksetup -listallhardwareports | awk '/Wi-Fi|AirPort/{getline; print $2; exit}')
[ -n "$d" ] && { networksetup -getairportpower "$d"; ipconfig getifaddr "$d" || echo sin-ip; }; echo ==
osascript -e 'set v to get volume settings' -e '(output volume of v as text) & " " & (output muted of v as text)'`;

/** Lo que dice la Mac de sí misma; cada parte, null si no se pudo leer. */
function entender(texto) {
  const [bat = "", red = "", vol = ""] = texto.split("==");
  const pct = /(\d+)%/.exec(bat);
  const v = /(\d+) (true|false)/.exec(vol);
  return {
    bateria: pct ? {
      pct: Number(pct[1]),
      enchufada: /AC Power/.test(bat),
      cargando: /; charging|finishing charge/.test(bat),
      queda: /(\d+:\d\d) remaining/.exec(bat)?.[1] ?? null,
    } : null,
    wifi: red.trim() ? { prendido: /: On/.test(red), conectado: /: On/.test(red) && !/sin-ip/.test(red) } : null,
    volumen: v ? (v[2] === "true" ? 0 : Number(v[1])) : null,
  };
}

const cmd = (label, action, args = {}, bind = action) => ({ label, key: shortcut(bind), act: { run: [action, args] } });

export default class Menubar {
  init(cx) {
    this.now = new Date();
    this.mac = {};
    if (!checking()) {
      this.leer(cx);
      cx.timer.every(30000, (cx) => { if (appWindow()?.visible) this.leer(cx); });
    }
    cx.timer.after(60050 - (Date.now() % 60000), (cx) => {
      const tick = (cx) => { this.now = new Date(); cx.notify(); };
      tick(cx);
      cx.timer.every(60000, tick);
    });
  }

  leer(cx) {
    cx.spawn(async (cx) => {
      let mac = {};
      try { mac = entender((await exec("sh", ["-c", LEER], { timeout: 8000 })).stdout); } catch {}
      if (JSON.stringify(mac) === JSON.stringify(this.mac)) return;
      this.mac = mac;
      cx.notify();
    });
  }

  /** Un ícono de la derecha, con su menú al apretarlo. */
  estado(id, tip, list, ...kids) {
    return h_flex().id(`me-${id}`).h_full().px(6).gap(4).items_center().tooltip(tip)
      .hover((s) => s.bg("#2a6fdb").text_color("#ffffff"))
      .on_mouse_down("left", (e, cx) => {
        cx.stop_propagation();
        openMenu(list(), { x: e.bounds.x, y: e.bounds.y + e.bounds.height });
      })
      .children(kids);
  }

  /** Wi-Fi, volumen y batería, en el orden de Snow Leopard. */
  estados() {
    const { wifi, volumen, bateria: b } = this.mac;
    const glifo = (n, w = 20) => svg(`${IMG}/${n}.svg`).flex_none().w(w).h(16);
    const abrir = (label, panel) => ({ label, act: { open: `x-apple.systempreferences:${panel}` } });
    const out = [];
    if (wifi) {
      const dice = !wifi.prendido ? tr("Wi-Fi: desactivado") : wifi.conectado ? tr("Wi-Fi: conectado") : tr("Wi-Fi: sin conexión");
      out.push(this.estado("wifi", dice, () => [{ label: dice, off: true }, { sep: true }, abrir(tr("Abrir preferencias de Red…"), "com.apple.Network-Settings.extension")], glifo(wifi.conectado ? "m-wifi" : "m-wifi-no")));
    }
    if (volumen !== null && volumen !== undefined) {
      const dice = volumen ? tr("Volumen: {}%", volumen) : tr("Sin sonido");
      const poner = (label, n) => ({ label, on: volumen === n, act: { volumen: n } });
      out.push(this.estado("vol", dice, () => [poner(tr("Máximo"), 100), poner(tr("Alto"), 75), poner(tr("Medio"), 50), poner(tr("Bajo"), 25), poner(tr("Sin sonido"), 0), { sep: true }, abrir(tr("Abrir preferencias de Sonido…"), "com.apple.Sound-Settings.extension")],
        glifo(`m-vol${volumen === 0 ? 0 : volumen < 34 ? 1 : volumen < 67 ? 2 : 3}`)));
    }
    if (b) {
      const poca = b.pct <= 20 && !b.enchufada;
      const dice = b.cargando ? (b.queda && b.queda !== "0:00" ? tr("{} hasta completar la carga", b.queda) : tr("Cargando")) : b.enchufada ? tr("La batería no se está cargando") : b.queda ? tr("Quedan {}", b.queda) : tr("Calculando el tiempo restante…");
      out.push(this.estado("bat", tr("Batería: {}% — {}", b.pct, dice), () => [
        { label: b.pct === 100 && b.enchufada ? tr("La batería está cargada") : dice, off: true },
        { label: b.enchufada ? tr("Fuente de alimentación: adaptador de corriente") : tr("Fuente de alimentación: batería"), off: true },
        { sep: true },
        abrir(tr("Abrir preferencias de Batería…"), "com.apple.Battery-Settings.extension"),
      ],
        h_flex().relative().flex_none().items_center()
          .child(div().relative().flex_none().w(23).h(11).rounded(2).border_1().border_color("#222222").bg("#ffffff70")
            .child(div().absolute().left(1).top(1).h(7).w(Math.max(1, (19 * b.pct) / 100)).rounded(1).bg(poca ? "#d4201a" : "#222222")))
          .child(div().flex_none().w(2).h(5).rounded_r(1).bg("#222222"))
          .when(b.enchufada, (el) => el.child(div().absolute().left(5).top(-1).child(pic("m-rayo", 13)))),
        div().child(`(${b.pct}%)`)));
    }
    return out;
  }

  menus() {
    const all = spaces();
    const s = all.find((x) => x.active);
    const tab = s?.tabs.find((t) => t.active);
    const front = panes().find((p) => p.focused);
    const name = front?.mod ? "Herdr" : front?.program?.shell ? "Terminal" : (front?.program?.name ?? "Herdr");
    return [
      ["huella", null, () => [
        { label: tr("Novedades de Herdr"), act: { run: ["app.whats_new"] } },
        { sep: true },
        cmd(tr("Preferencias…"), "app.settings"),
        { label: tr("Iniciar salvapantallas"), act: { saver: true } },
        { sep: true },
        ...layouts().map((l) => ({ label: tr("Diseño: {}", l === MOD ? "Snow Leopard 2009" : l === "win98" ? "Windows 98" : l === "main" ? "Herdr" : l), on: l === shared("layout"), act: { run: ["layout.switch", { name: l }] } })),
      ]],
      ["app", name, () => [cmd(tr("Ocultar Herdr"), "app.hide"), cmd(tr("Ocultar los demás"), "app.hide_others"), { label: tr("Mostrar todo"), act: { run: ["app.show_all"] } }, { sep: true }, cmd(tr("Salir de Herdr"), "app.quit")]],
      ["archivo", tr("Archivo"), () => [
        cmd(tr("Nueva pestaña"), "tab.new"),
        cmd(tr("Nuevo espacio"), "space.new"),
        { sep: true },
        cmd(tr("Cambiar nombre de la pestaña…"), "tab.rename"),
        cmd(tr("Cambiar nombre del espacio…"), "space.rename"),
        { sep: true },
        { label: tr("Cerrar pestaña…"), off: !tab, act: tab ? { ask: { title: tr("¿Cerrar la pestaña “{}”?", tab.name), detail: tr("Se terminan los programas que estén corriendo adentro."), yes: tr("Cerrar"), command: ["tab.close", { id: tab.id, confirmed: true }] } } : null },
      ]],
      ["edicion", tr("Edición"), () => [
        { label: tr("Copiar"), key: "⌘C", act: { run: ["terminal.copy"] } },
        { label: tr("Pegar"), key: "⌘V", act: { run: ["terminal.paste"] } },
        { label: tr("Seleccionar todo"), key: "⌘A", act: { run: ["terminal.select_all"] } },
        { sep: true },
        { label: tr("Buscar…"), act: { run: ["terminal.search"] } },
      ]],
      ["vista", tr("Visualización"), () => [
        cmd(tr("Agrandar todo"), "app.zoom_in"), cmd(tr("Achicar todo"), "app.zoom_out"), cmd(tr("Tamaño normal"), "app.zoom_reset"),
        { sep: true },
        cmd(tr("Dividir a la derecha"), "pane.split", { direction: "right" }, "pane.split:right"),
        cmd(tr("Dividir abajo"), "pane.split", { direction: "down" }, "pane.split:down"),
        cmd(tr("Agrandar el panel"), "pane.zoom"),
      ]],
      ["ventana", tr("Ventana"), () => [
        cmd(tr("Minimizar Herdr"), "window.minimize"),
        { label: tr("Mandar la pestaña al Dock"), off: !tab, act: { run: [`${MOD}.minimizar`] } },
        { sep: true },
        ...(s?.tabs ?? []).slice(0, 12).map((t) => ({ label: t.name, on: t.active, act: { run: t.active ? [`${MOD}.restaurar`] : ["tab.select", { id: t.id }] } })),
        { sep: true },
        ...all.slice(0, 12).map((x) => ({ label: tr("Espacio: {}", x.name), on: x.active, act: { run: ["space.select", { id: x.id }] } })),
      ]],
      ["ayuda", tr("Ayuda"), () => [cmd(tr("Atajos de teclado"), "app.help"), cmd(tr("Todos los comandos"), "app.palette")]],
    ];
  }

  render(cx) {
    const w = appWindow();
    // El menú del volumen avisa que cambió algo.
    const aviso = shared("leopard.leer") ?? 0;
    if (this.aviso !== undefined && aviso !== this.aviso) this.leer(cx);
    this.aviso = aviso;
    // En ventana común, macOS dibuja su propio semáforo a la izquierda.
    const room = w?.platform === "macos" && !w.fullscreen ? 66 : 10;
    const items = this.menus().map(([id, label, list]) =>
      h_flex().id(`mb-${id}`).h_full().px(9).items_center()
        .when(id === "app", (e) => e.font_weight(700))
        .hover((s) => s.bg("#2a6fdb").text_color("#ffffff"))
        .on_mouse_down("left", (e, cx) => {
          cx.stop_propagation();
          openMenu(list(), { x: e.bounds.x, y: e.bounds.y + e.bounds.height });
        })
        .child(label ?? pic("huella", 17)));
    const tray = agents().slice(0, 8).map((a) =>
      own(div().id(`ag-${a.address}`).relative().flex_none().w(18).h(18).tooltip(`${a.program?.name ?? tr("Agente")}: ${ESTADO[a.status] ? tr(ESTADO[a.status]) : a.status} — ${a.space_name}, ${a.tab_name}`).on_click(() => run("agent.focus", { terminal: a.address })))
        .child(programPic(a.program, 18))
        .when(Boolean(BADGE[a.status]), (el) => el.child(div().absolute().right(-3).bottom(-2).child(pic(BADGE[a.status], 9)).when(a.status !== "done", (b) => b.loop("opacity", { from: 0.35, to: 1, period: a.status === "blocked" ? 700 : 1600 })))));
    const d = this.now;
    return h_flex()
      .id("menubar").relative().size_full().items_center().pl(room).pr(4)
      .bg("#f4f4f4e8").font_family(FONT).text_size(13).text_color("#111111")
      .child(div().absolute().top(0).left(0).w_full().h(11).bg("#ffffff80"))
      .child(div().absolute().bottom(0).left(0).w_full().h(1).bg("#00000070"))
      .child(h_flex().relative().h_full().items_center().children(items))
      .child(div().flex_1())
      .child(h_flex().relative().flex_none().gap(9).items_center().children(tray)      )
      .child(h_flex().relative().flex_none().h_full().pl(8).items_center().children(this.estados())
        .child(div().px(6).child(`${tr(DIAS[d.getDay()])} ${d.getDate()}  ${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`))
        .child(own(h_flex().id("me-lupa").h_full().px(7).items_center().tooltip(tr("Buscar en Herdr")).hover((s) => s.bg("#2a6fdb").text_color("#ffffff")).on_click(() => run("app.palette")))
          .child(svg(`${IMG}/m-lupa.svg`).flex_none().w(14).h(14))));
  }
}
