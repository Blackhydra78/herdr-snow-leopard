// El escritorio vacío: el disco arriba a la derecha, como en el Finder.
import { div } from "gpui-kit";
import { exec } from "herdr";
import { pic, own, FONT } from "./kit.js";

export default class Escritorio {
  render() {
    return div().relative().size_full().font_family(FONT)
      .child(own(div().id("disco").absolute().top(14).right(16).w(104).flex().flex_col().items_center().gap(2)
        .on_click(() => exec("open", ["/"]).catch(() => {})))
        .child(pic("disco", 58))
        .child(div().px(6).rounded(7).bg("#00000048").text_color("#ffffff").text_size(12).child("Macintosh HD")));
  }
}
