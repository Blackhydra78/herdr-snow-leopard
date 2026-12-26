// Solitaire (Klondike), adapted from mods/win98/sol.js of Herdr
// (https://github.com/herdrdev/herdr-app), Apache License 2.0: see LICENSE-APACHE.
// Changed for this layout: window, options, texts, scaling, score and undo
// handling. The cards are this layout's own (naipes.py).
//
// Se mide en px sin zoom; las posiciones del mouse vienen con zoom.
import { div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { shared, setShared, props, playSound, settings } from "herdr";
import { FONT, IMG, SOL, pic, own, shade, zoom, openMenu, solitario } from "./kit.js";
import { t as tr } from "./idioma.js";

const W = 596, H = 355, CW = 71, CH = 96;
const CFG = "leopard.sol.cfg";
const rank = (c) => (c % 13) + 1;
const suit = (c) => Math.floor(c / 13);
const red = (c) => suit(c) < 2;
const copy = (x) => JSON.parse(JSON.stringify(x));
const cfg = () => ({ saca: 3, puntaje: true, dorso: 0, ...(shared(CFG) ?? {}) });

export default class Solitario {
  init() {
    this.id = props()?.overlay;
    this.lastReq = shared("leopard.sol.req")?.t;
    this.deal();
  }
  close() {
    this.stop();
    if (this.id && shared(SOL)?.id === this.id) setShared(SOL, null);
  }
  deal() {
    this.stop();
    const cards = Array.from({ length: 52 }, (_, i) => i);
    for (let i = 51; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    this.g = { stock: cards, waste: [], tab: [], home: [[], [], [], []], score: 0 };
    for (let i = 0; i < 7; i++) this.g.tab.push(cards.splice(0, i + 1).map((c, j) => ({ c, up: j === i })));
    this.seconds = 0; this.running = false; this.won = false; this.undo = null;
    this.pick = null; this.press = null; this.drag = null; this.trails = [];
  }
  stop() {
    this.clock?.cancel(); this.clock = null;
    this.quieta();
  }
  /** Corta la animación del final; dice si había una. */
  quieta() {
    const habia = Boolean(this.anim);
    this.anim?.cancel(); this.anim = null;
    return habia;
  }
  begin(cx) {
    if (this.won || this.clock) return;
    this.running = true;
    this.clock = cx.timer.every(1000, (cx) => {
      this.seconds++;
      if (cfg().puntaje && this.seconds % 10 === 0) this.g.score -= 2;
      cx.notify();
    });
  }
  suma(n) { if (cfg().puntaje) this.g.score += n; }
  save(cx) { this.undo = copy(this.g); this.begin(cx); }
  pile(loc) { return loc.type === "tab" ? this.g.tab[loc.i] : loc.type === "home" ? this.g.home[loc.i] : this.g.waste; }
  cards(loc) { return this.pile(loc).slice(loc.n).map((c) => (typeof c === "number" ? c : c.c)); }
  validPick(loc) {
    const p = this.pile(loc);
    if (loc.n < 0 || !p.length) return false;
    if (loc.type !== "tab") return loc.n === p.length - 1;
    if (!p[loc.n]?.up) return false;
    for (let j = loc.n + 1; j < p.length; j++)
      if (!p[j].up || red(p[j].c) === red(p[j - 1].c) || rank(p[j].c) + 1 !== rank(p[j - 1].c)) return false;
    return true;
  }
  move(from, to, cx) {
    if (!from || !this.validPick(from) || (from.type === to.type && (from.i === to.i || to.type === "home"))) return false;
    const cards = this.cards(from), c = cards[0], dest = this.pile(to), last = dest[dest.length - 1];
    if (to.type === "home") {
      if (cards.length !== 1 || rank(c) !== dest.length + 1 || (last !== undefined && suit(last) !== suit(c))) return false;
    } else if (to.type === "tab") {
      if (!last ? rank(c) !== 13 : !last.up || red(last.c) === red(c) || rank(last.c) !== rank(c) + 1) return false;
    } else return false;
    this.save(cx);
    this.pile(from).splice(from.n);
    dest.push(...(to.type === "tab" ? cards.map((c) => ({ c, up: true })) : cards));
    this.suma(to.type === "home" ? 10 : from.type === "home" ? -15 : from.type === "waste" ? 5 : 0);
    this.pick = this.press = this.drag = null;
    if (this.g.home.every((p) => p.length === 13)) this.victory(cx);
    cx.notify();
    return true;
  }
  foundation(loc, cx) {
    if (!this.validPick(loc) || this.cards(loc).length !== 1) return;
    for (let i = 0; i < 4; i++) if (this.move(loc, { type: "home", i }, cx)) return;
  }
  stock(cx) {
    if (this.quieta()) return cx.notify();
    if (this.won || (!this.g.stock.length && !this.g.waste.length)) return;
    this.save(cx); this.pick = null;
    const { saca } = cfg();
    if (this.g.stock.length) {
      for (let i = 0; i < saca && this.g.stock.length; i++) this.g.waste.push(this.g.stock.pop());
    } else { this.g.stock = this.g.waste.reverse(); this.g.waste = []; this.suma(saca === 1 ? -100 : -20); }
    cx.notify();
  }
  down(loc, e, cx) {
    cx.stop_propagation();
    if (this.quieta()) return cx.notify();
    if (this.pick && this.move(this.pick, loc, cx)) return;
    const carta = loc.type === "tab" ? this.pile(loc)[loc.n] : null;
    if (carta && !carta.up) {
      if (loc.n === this.pile(loc).length - 1) { this.save(cx); this.pile(loc)[loc.n].up = true; this.suma(5); cx.notify(); }
      return;
    }
    if (!this.validPick(loc)) { this.pick = null; return cx.notify(); }
    this.press = { loc, x: e.position.x, y: e.position.y, dx: (e.local_position?.x ?? 0) / zoom(), dy: (e.local_position?.y ?? 0) / zoom() };
    cx.notify();
  }
  point(e) {
    return { x: (e.position.x - e.bounds.x) / zoom(), y: (e.position.y - e.bounds.y) / zoom() };
  }
  target(x, y) {
    if (y < 116) { for (let i = 0; i < 4; i++) if (x >= 258 + i * 82 && x <= 329 + i * 82) return { type: "home", i }; }
    if (y >= 122) { const i = Math.floor((x - 12) / 82); if (i >= 0 && i < 7 && x <= 83 + i * 82) return { type: "tab", i }; }
    return null;
  }
  victory(cx) {
    this.stop(); this.won = true; this.running = false; this.pick = this.drag = this.press = null;
    if (settings()?.sounds?.enabled !== false) try { playSound("done"); } catch {}
    this.trails = []; this.frame = 0; this.launched = 0; this.flying = null;
    this.anim = cx.timer.every(33, (cx) => {
      this.frame++;
      if (!this.flying) {
        if (this.launched === 52) { this.quieta(); return cx.notify(); }
        const n = this.launched++;
        this.flying = { c: suit(this.g.home[n % 4][0]) * 13 + 12 - Math.floor(n / 4), x: 258 + (n % 4) * 82, y: 10, vx: -3 - Math.random() * 4, vy: -2 };
      }
      const f = this.flying; f.x += f.vx; f.y += f.vy; f.vy += 0.7;
      if (f.y >= H - CH) { f.y = H - CH; f.vy = -Math.max(4, Math.abs(f.vy) * 0.8); }
      this.trails.push({ c: f.c, x: f.x, y: f.y });
      if (this.trails.length > 300) this.trails.shift();
      if (f.x < -CW) this.flying = null;
      if (this.frame > 5200) this.quieta();
      cx.notify();
    });
  }
  command(r, cx) {
    if (r.cfg) setShared(CFG, { ...cfg(), ...r.cfg });
    if (r.cmd === "repartir") this.deal();
    if (r.cmd === "deshacer" && this.undo) {
      this.stop();
      this.g = this.undo; this.undo = null; this.pick = this.drag = this.press = null; this.trails = []; this.won = false;
      this.begin(cx);
    }
    cx.notify();
  }
  opciones(e) {
    const c = cfg();
    const it = (label, k, v) => ({ label, on: c[k] === v, act: { sol: { cfg: { [k]: v } } } });
    openMenu([
      it(tr("Sacar de a una"), "saca", 1), it(tr("Sacar de a tres"), "saca", 3),
      { sep: true },
      it(tr("Con puntaje"), "puntaje", true), it(tr("Sin puntaje"), "puntaje", false),
      { sep: true },
      it(tr("Dorso azul"), "dorso", 0), it(tr("Dorso violeta"), "dorso", 1),
    ], { x: e.bounds.x, y: e.bounds.y + e.bounds.height });
  }
  card(c, up = true, selected = false) {
    const file = up ? `${selected ? "select-" : ""}${suit(c)}-${rank(c)}` : `back-${cfg().dorso}`;
    return div().relative().w(CW).h(CH).child(image(`${IMG}/naipes/${file}.svg`).w(CW).h(CH));
  }
  mesa() {
    const table = div().id("sol-mesa").relative().w(W).h(H).flex_none().overflow_hidden()
      .on_mouse_down("left", (_e, cx) => { cx.stop_propagation(); if (this.quieta()) cx.notify(); })
      .on_hover((h, cx) => { if (!h && this.press) { this.press = this.drag = null; cx.notify(); } })
      .on_mouse_move((e, cx) => {
        if (!this.press) return;
        if (this.drag || Math.abs(e.position.x - this.press.x) + Math.abs(e.position.y - this.press.y) > 4) {
          const p = this.point(e);
          this.drag = { x: p.x - this.press.dx, y: p.y - this.press.dy }; this.pick = null; cx.notify();
        }
      })
      .on_mouse_up("left", (e, cx) => {
        if (!this.press) return;
        const from = this.press.loc;
        if (this.drag) { const p = this.point(e), to = this.target(p.x, p.y); if (to) this.move(from, to, cx); this.pick = null; }
        else this.pick = this.pick && JSON.stringify(this.pick) === JSON.stringify(from) ? null : from;
        this.press = this.drag = null; cx.notify();
      })
      .child(shade("#1f8a45", "#0c5a28"));
    const spot = (x, y) => div().absolute().left(x).top(y).w(CW).h(CH).border(1).border_color("#00000055").bg("#00000018").rounded(3);
    table.child(spot(12, 10).id("sol-mazo")
      .when(this.g.stock.length > 0, (el) => el.child(this.card(0, false)))
      .when(!this.g.stock.length, (el) => el.flex().items_center().justify_center().text_size(32).text_color("#00000070").child("↻"))
      .on_mouse_down("left", (_e, cx) => { cx.stop_propagation(); this.stock(cx); }));
    const add = (loc, c, x, y, up = true) => {
      const de = (l) => l && l.type === loc.type && l.i === loc.i && loc.n >= l.n;
      if (this.drag && de(this.press?.loc)) return;
      table.child(this.card(c, up, Boolean(de(this.pick))).absolute().left(x).top(y).id(`sol-${loc.type}-${loc.i}-${loc.n}`)
        .on_mouse_down("left", (e, cx) => this.down(loc, e, cx))
        .on_click((e, cx) => { cx.stop_propagation(); if (e.click_count >= 2 && up) { this.press = this.pick = null; this.foundation(loc, cx); } }));
    };
    const w = this.g.waste, desde = w.length - Math.min(cfg().saca, w.length);
    for (let j = desde; j < w.length; j++) add({ type: "waste", i: 0, n: j }, w[j], 94 + (j - desde) * 15, 10);
    for (let i = 0; i < 4; i++) {
      const p = this.g.home[i], loc = { type: "home", i, n: p.length - 1 };
      table.child(spot(258 + i * 82, 10).id(`sol-casa-${i}`).on_mouse_down("left", (e, cx) => this.down(loc, e, cx)));
      // La de abajo, para que se vea mientras se arrastra la de arriba.
      if (p.length > 1) table.child(this.card(p[p.length - 2]).absolute().left(258 + i * 82).top(10));
      if (p.length) add(loc, p[p.length - 1], 258 + i * 82, 10);
    }
    for (let i = 0; i < 7; i++) {
      const p = this.g.tab[i];
      let y = 126;
      table.child(spot(12 + i * 82, y).id(`sol-col-${i}`).on_mouse_down("left", (e, cx) => this.down({ type: "tab", i, n: 0 }, e, cx)));
      const caras = p.filter((c) => c.up).length;
      const step = Math.min(18, (H - 126 - CH - (p.length - caras) * 7) / Math.max(1, caras - 1));
      p.forEach((c, n) => { add({ type: "tab", i, n }, c.c, 12 + i * 82, y, c.up); y += c.up ? Math.max(4, step) : 7; });
    }
    if (this.drag && this.press) this.cards(this.press.loc).forEach((c, i) => table.child(this.card(c).absolute().left(this.drag.x).top(this.drag.y + i * 18)));
    for (const f of this.trails) table.child(this.card(f.c).absolute().left(f.x).top(f.y));
    return table;
  }
  render(cx) {
    const r = shared("leopard.sol.req");
    if (r && r.t !== this.lastReq) { this.lastReq = r.t; this.command(r, cx); }
    if (shared(SOL)?.min) {
      this.stop(); this.drag = this.press = null;
      return div();
    }
    if (this.running && !this.won && !this.clock) this.begin(cx);
    const luz = (name, tip, fn) => own(div().id(`sol-l-${name}`).relative().flex_none().w(14).h(14).tooltip(tip).on_click(fn))
      .child(pic(name, 14))
      .child(div().id(`sol-lx-${name}`).absolute().top(0).left(0).opacity(0).hover((s) => s.opacity(1)).child(pic(`${name}-x`, 14)));
    const boton = (id, text, off) => own(h_flex().id(id).relative().h(20).px(10).items_center().rounded(4).overflow_hidden()
      .border(1).border_color("#8e8e8e").bg("#f6f6f6").text_color(off ? "#a5a5a5" : "#111111")
      .child(div().absolute().bottom(0).left(0).w_full().h(9).bg("#e2e2e2"))
      .child(div().relative().child(text)));
    const s = this.seconds;
    return v_flex().id("solitario").w(W + 2).rounded(7).overflow_hidden().border(1).border_color("#000000a0").bg("#c9c9c9").shadow_lg()
      .font_family(FONT).text_size(12).text_color("#1b1b1b")
      .child(h_flex().relative().flex_none().h(24).px(8).items_center()
        .on_click((e) => { if (e.click_count >= 2) solitario("min"); })
        .id("sol-titulo")
        .child(div().absolute().bottom(0).left(0).w_full().h(11).bg("#00000012"))
        .child(div().absolute().bottom(0).left(0).w_full().h(1).bg("#515151"))
        .child(h_flex().relative().flex_none().w(62).gap(7).items_center()
          .child(luz("rojo", tr("Cerrar"), () => solitario("cerrar")))
          .child(luz("amarillo", tr("Mandar al Dock"), () => solitario("min")))
          .child(pic("gris", 14)))
        .child(div().relative().flex_1().text_center().child(tr("Solitario")))
        .child(div().flex_none().w(62)))
      .child(this.mesa())
      .child(h_flex().flex_none().h(30).px(8).gap(7).items_center().border_t(1).border_color("#515151")
        .child(boton("sol-repartir", tr("Repartir")).on_click((_e, cx) => this.command({ cmd: "repartir" }, cx)))
        .child(boton("sol-deshacer", tr("Deshacer"), !this.undo).on_click((_e, cx) => this.command({ cmd: "deshacer" }, cx)))
        .child(boton("sol-opciones", tr("Opciones")).on_click((e) => this.opciones(e)))
        .child(div().flex_1().text_center().font_weight(700).child(this.won ? tr("¡Ganaste!") : ""))
        .when(cfg().puntaje, (el) => el.child(div().px(6).child(tr("Puntos: {}", this.g.score))))
        .child(div().px(6).child(tr("Tiempo: {}", `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`))));
  }
}
