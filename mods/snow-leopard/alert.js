// El aviso antes de cerrar algo: Enter confirma, Esc cancela.
import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, run, closeOverlay } from "herdr";
import { FONT, pic, shade } from "./kit.js";
import { t as tr } from "./idioma.js";

export default class Alert {
  init(cx) {
    this.focus = cx.focus_handle();
    this.focus.focus();
  }
  yes() {
    const p = props();
    closeOverlay(p.overlay);
    run(p.command[0], p.command[1] ?? {});
  }
  render(_cx) {
    const p = props() ?? {};
    const btn = (id, text, blue, fn) =>
      h_flex().id(id).relative().h(23).min_w(86).px(14).items_center().justify_center().rounded(5).overflow_hidden()
        .border(1).border_color(blue ? "#2a559c" : "#8e8e8e").bg(blue ? "#7db4f4" : "#f6f6f6")
        .hover((s) => s.opacity(0.88)).on_click(fn)
        .child(div().absolute().bottom(0).left(0).w_full().h(11).bg(blue ? "#4b91ea" : "#e2e2e2"))
        .child(div().relative().child(text));
    return v_flex().id("alert").track_focus(this.focus)
      .on_key_down((e, cx) => { if (e.key === "enter") { cx.stop_propagation(); this.yes(); } })
      .size_full().p(18).bg("#ececec").border(1).border_color("#00000070").rounded(7)
      .font_family(FONT).text_color("#111111")
      .child(h_flex().flex_1().gap(16).items_start().child(pic("inicio", 56))
        .child(v_flex().flex_1().min_w(0).gap(7).child(div().text_size(13).font_weight(700).child(p.title ?? "")).child(div().text_size(11.5).child(p.detail ?? ""))))
      .child(h_flex().flex_none().justify_end().gap(11).text_size(13)
        .child(btn("no", tr("Cancelar"), false, () => closeOverlay(props().overlay)))
        .child(btn("si", p.yes ?? tr("Aceptar"), true, () => this.yes())));
  }
}
