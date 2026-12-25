// La barra de título: semáforo, título al centro. Rojo cierra (pregunta),
// amarillo manda la pestaña al Dock, verde agranda el panel.
import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, props, run, home } from "herdr";
import { MOD, FONT, pic, shade, own, ask, openMenu, shortcut } from "./kit.js";
import { t as tr } from "./idioma.js";

export function paneTitle(p) {
  if (!p) return "";
  if (p.mod) return p.name ?? p.title ?? p.mod;
  const h = home();
  const dir = !p.cwd ? "" : p.cwd === h ? "~" : p.cwd.split("/").pop();
  const prog = p.program?.name ?? "Terminal";
  const t = (p.name ?? p.title ?? "").trim();
  return !p.program || p.program.shell ? `${dir} — ${prog}` : `${prog} — ${t && t !== prog ? t : dir}`;
}

export default class PaneWindow {
  render(_cx) {
    const id = props()?.pane;
    const p = panes().find((x) => x.pane === id);
    const on = Boolean(p?.focused);
    const close = () => ask({ title: tr("¿Cerrar “{}”?", paneTitle(p).slice(0, 48)), detail: tr("Se termina el programa que está corriendo en esta ventana."), yes: tr("Cerrar"), command: ["pane.close", { pane: id }] });
    const light = (name, tip, fn) =>
      own(div().id(`l-${name}-${id}`).relative().flex_none().w(14).h(14).tooltip(tip).on_click(fn))
        .child(pic(on ? name : "gris", 14))
        .child(div().id(`lx-${name}-${id}`).absolute().top(0).left(0).opacity(0).hover((s) => s.opacity(1)).child(pic(`${name}-x`, 14)));
    return h_flex()
      .id(`tb-${id}`).relative().size_full().items_center().px(8).rounded_t(6)
      .font_family(FONT).text_size(12)
      .bg(on ? "#c9c9c9" : "#e6e6e6")
      .on_click((e) => (e.click_count >= 2 ? run(`${MOD}.minimizar`) : run("pane.focus", { pane: id })))
      .on_mouse_down("right", (_e, cx) => {
        cx.stop_propagation();
        openMenu([
          { label: tr("Dividir a la derecha"), key: shortcut("pane.split:right"), act: { run: ["pane.split", { direction: "right", pane: id }] } },
          { label: tr("Dividir abajo"), key: shortcut("pane.split:down"), act: { run: ["pane.split", { direction: "down", pane: id }] } },
          { label: p?.zoomed ? tr("Volver al tamaño normal") : tr("Agrandar"), key: shortcut("pane.zoom"), act: { run: ["pane.zoom", { pane: id }] } },
          { sep: true },
          { label: tr("Cambiar nombre…"), act: { run: ["pane.rename", { pane: id }] } },
        ]);
      })
      .child(div().absolute().top(1).left(5).right(5).h(1).bg("#ffffffb0"))
      .child(div().absolute().bottom(0).left(0).w_full().h(11).bg(on ? "#00000012" : "#00000006"))
      .child(div().absolute().bottom(0).left(0).w_full().h(1).bg(on ? "#515151" : "#9a9a9a"))
      .child(h_flex().relative().flex_none().w(62).gap(7).items_center()
        .child(light("rojo", tr("Cerrar"), close))
        .child(light("amarillo", tr("Mandar al Dock"), () => run(`${MOD}.minimizar`)))
        .child(light("verde", p?.zoomed ? tr("Volver al tamaño normal") : tr("Agrandar"), () => run("pane.zoom", { pane: id }))))
      .child(div().relative().flex_1().min_w(0).truncate().text_center().text_color(on ? "#1b1b1b" : "#7d7d7d").child(paneTitle(p)))
      .child(div().flex_none().w(62));
  }
}
