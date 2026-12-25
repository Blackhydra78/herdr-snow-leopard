// El salvapantallas: luces de colores que se cruzan sobre negro. Se mueven
// solas (loop nativo). Se va con el mouse, un clic, una tecla, o si un agente
// necesita algo.
import { div } from "gpui-kit";
import { props, closeOverlay, setShared, agents } from "herdr";
import { pic, zoom } from "./kit.js";

const BEAMS = 6;
const LIGHTS = 11;
export default class Saver {
  init(cx) {
    this.focus = cx.focus_handle();
    this.focus.focus();
    this.size = null;
    this.from = null;
    this.born = Date.now();
  }
  end() {
    setShared("leopard.saver", null);
    closeOverlay(props().overlay);
  }
  close() {
    setShared("leopard.saver", null);
  }
  render(cx) {
    if (agents().some((a) => a.status === "blocked")) cx.spawn(async () => this.end());
    const root = div().id("saver").relative().size_full().overflow_hidden().bg("#000000").track_focus(this.focus)
      .on_size_change((s, cx) => { this.size = { w: s.width, h: s.height }; cx.notify(); })
      .on_key_down((_e, cx) => { cx.stop_propagation(); this.end(); })
      .on_mouse_down("left", () => this.end())
      .on_mouse_move((e) => {
        const p = e.position ?? e.local_position;
        if (!p || Date.now() - this.born < 900) return;
        this.from ??= p;
        if (Math.abs(p.x - this.from.x) + Math.abs(p.y - this.from.y) > 6) this.end();
      });
    if (!this.size) return root;
    // Cada color es un haz: sus luces comparten el ritmo y cambian solo cuánto
    // se alejan del centro, así quedan siempre en línea y el haz gira y se estira.
    // (loop cuenta en px de ventana; w() y h(), en px sin zoom.)
    const { w, h } = this.size;
    const z = zoom();
    const orbs = [];
    for (let c = 0; c < BEAMS; c++) {
      for (let k = 1; k <= LIGHTS; k++) {
        const far = k / LIGHTS;
        const d = 250 - far * 185;
        const ax = w * 0.47 * far * (c % 2 ? -1 : 1);
        const ay = h * 0.46 * far * (c % 3 ? -1 : 1);
        const x = w / 2 - (d * z) / 2;
        const y = h / 2 - (d * z) / 2;
        orbs.push(
          div().absolute().top(0).left(0).w(d).h(d)
            .loop("left", { from: x - ax, to: x + ax, period: 11000 + c * 2300 })
            .child(div().absolute().top(0).left(0).w(d).h(d)
              .loop("top", { from: y - ay, to: y + ay, period: 8300 + c * 3100 })
              .child(pic(`o${c + 1}`, d).loop("opacity", { from: 0.4, to: 0.85, period: 2400 + c * 700 + k * 90 }))));
      }
    }
    return root.children(orbs);
  }
}
