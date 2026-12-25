// El efecto genio: la imagen de la ventana, cortada en franjas, se afina hacia
// su ícono del Dock y se va por el embudo (o vuelve, con dir "sale").
// Dura medio segundo: es el único lugar donde un reloj dibuja cuadro a cuadro.
import { div, image } from "gpui-kit";
import { props, run, closeOverlay } from "herdr";
import { zoom } from "./kit.js";

const MS = 520;
const FRANJA = 6;
// Las medidas del diseño (layouts/snow-leopard.json), en px sin zoom.
const VENTANA = { arriba: 24 + 16, lado: 12, abajo: 92 + 16 };

const lerp = (a, b, k) => a + (b - a) * k;
const tope = (k) => Math.min(1, Math.max(0, k));
const suave = (k) => k * k * (3 - 2 * k);

export default class Genio {
  init(cx) {
    this.size = null;
    this.t = null;
    // Si algo falla, igual queda hecho lo que se pidió y la capa se va.
    cx.timer.after(2500, () => this.fin());
  }
  hacer() {
    if (this.hecho) return;
    this.hecho = true;
    const [c, a] = props().then;
    run(c, a);
  }
  fin() {
    if (this.listo) return;
    this.listo = true;
    this.hacer();
    closeOverlay(props().overlay);
  }
  arrancar(cx) {
    this.t = 0;
    if (props().dir !== "sale") this.hacer();
    const t0 = Date.now();
    const paso = (cx) => {
      if (this.listo) return;
      this.t = tope((Date.now() - t0) / MS);
      cx.notify();
      if (this.t < 1) return cx.timer.after(14, paso);
      this.hacer();
      // Al volver, la ventana de verdad se dibuja debajo antes de sacar la imagen.
      cx.timer.after(props().dir === "sale" ? 90 : 0, () => this.fin());
    };
    cx.timer.after(30, paso);
    cx.notify();
  }
  render() {
    const { img, dir, dx, ancho } = props();
    const root = div().id("genio").relative().size_full().overflow_hidden()
      .on_size_change((s, cx) => {
        const z = zoom();
        const nueva = !this.size;
        this.size = { w: s.width / z, h: s.height / z };
        // Un momento para que la imagen se cargue antes de moverla.
        if (nueva) cx.timer.after(60, (cx) => this.arrancar(cx));
        cx.notify();
      });
    if (!this.size) return root;
    const { w: W, h: H } = this.size;
    if (this.t === null) return root.child(div().absolute().top(0).left(0).opacity(0.01).child(image(img).w(W).h(H)));

    const t = dir === "sale" ? 1 - this.t : this.t;
    const x0 = VENTANA.lado, x1 = W - VENTANA.lado, y0 = VENTANA.arriba, y1 = H - VENTANA.abajo;
    const boca = H - 12 - ancho * 0.55;
    const bx0 = W / 2 + dx - ancho * 0.36, bx1 = W / 2 + dx + ancho * 0.36;
    // Primero se forma el embudo; después la ventana se desliza por él.
    const embudo = suave(tope(t / 0.45));
    const baja = Math.pow(tope((t - 0.28) / 0.72), 1.7);
    const arriba = lerp(y0, boca, baja), abajo = lerp(y1, boca, embudo);
    const alto = abajo - arriba;
    if (alto < 1) return root;
    const n = Math.ceil(alto / FRANJA);
    for (let i = 0; i < n; i++) {
      const y = arriba + i * FRANJA;
      const k = embudo * suave(tope((y + FRANJA / 2 - y0) / (boca - y0)));
      const l = lerp(x0, bx0, k), r = lerp(x1, bx1, k);
      const e = (r - l) / (x1 - x0);
      const v = lerp(y0, y1, (i * FRANJA) / alto);
      root.child(div().absolute().left(l).top(y).w(r - l).h(Math.min(FRANJA + 0.6, abajo - y)).overflow_hidden()
        .child(image(img).absolute().left(-x0 * e).top(-v * e).w(W * e).h(H * e)));
    }
    return root;
  }
}
