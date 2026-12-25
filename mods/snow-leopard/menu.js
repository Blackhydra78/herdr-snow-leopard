// Un menú desplegable: blanco traslúcido, la opción marcada en azul.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, closeOverlay } from "herdr";
import { FONT, ROW, SEP, perform, shade } from "./kit.js";

export default class Menu {
  init(cx) {
    this.at = -1;
    this.focus = cx.focus_handle();
    this.focus.focus();
  }
  choose(it) {
    if (!it || it.sep || it.off) return;
    closeOverlay(props().overlay);
    perform(it.act);
  }
  key(e, cx) {
    const items = props()?.items ?? [];
    const step = e.key === "down" ? 1 : e.key === "up" ? -1 : 0;
    if (step) {
      for (let n = 0, i = this.at; n < items.length; n++) {
        i = (i + step + items.length) % items.length;
        if (!items[i].sep && !items[i].off) { this.at = i; break; }
      }
    } else if (e.key === "enter" || e.key === "space") this.choose(items[this.at]);
    else return;
    cx.stop_propagation();
    cx.notify();
  }
  render(_cx) {
    const rows = (props()?.items ?? []).map((it, i) => {
      if (it.sep) return div().h(SEP).flex().flex_col().justify_center().child(div().h(1).w_full().bg("#d2d2d2"));
      const on = this.at === i && !it.off;
      return h_flex().id(`m-${i}`).relative().h(ROW).pl(20).pr(12).items_center()
        .text_color(it.off ? "#a5a5a5" : on ? "#ffffff" : "#111111")
        .on_hover((h, cx) => { if (h) { this.at = i; cx.notify(); } })
        .on_click(() => this.choose(it))
        .when(on, (el) => el.child(shade("#5d94f0", "#1a57d6")))
        .when(Boolean(it.on), (el) => el.child(div().absolute().left(6).child("✓")))
        .child(div().relative().flex_1().min_w(0).truncate().child(it.label))
        .when(Boolean(it.key), (el) => el.child(div().relative().flex_none().pl(22).child(it.key)));
    });
    return v_flex().id("menu").track_focus(this.focus).on_key_down((e, cx) => this.key(e, cx))
      .size_full().py(4).bg("#fdfdfdf4").border(1).border_color("#00000040").rounded(5).overflow_hidden()
      .font_family(FONT).text_size(13).children(rows);
  }
}
