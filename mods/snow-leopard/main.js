// Snow Leopard para Herdr: un solo mod con roles, según props().role:
//   menubar  la barra de menú de arriba        window  la barra de título de cada panel
//   dock     el Dock (y el reloj de inactividad) menu   un menú desplegable
//   alert    el aviso antes de cerrar           saver   el salvapantallas
//   genio    la ventana yendo al Dock, o volviendo
//   vacio    el escritorio cuando no hay ventana a la vista
//   solitario  el juego, en una ventana flotante
import { View, div } from "gpui-kit";
import { props } from "herdr";
import Menubar from "./menubar.js";
import Dock from "./dock.js";
import PaneWindow from "./window.js";
import Menu from "./menu.js";
import Alert from "./alert.js";
import Saver from "./saver.js";
import Genio from "./genio.js";
import Escritorio from "./escritorio.js";
import Solitario from "./solitario.js";

const ROLES = { menubar: Menubar, dock: Dock, window: PaneWindow, menu: Menu, alert: Alert, saver: Saver, genio: Genio, vacio: Escritorio, solitario: Solitario };

export default class SnowLeopard extends View {
  init(p, cx) {
    const R = ROLES[(props() ?? p ?? {}).role];
    this.role = R ? new R() : null;
    this.role?.init?.(cx);
  }
  // Al cerrarse una copia (Esc incluido), su rol limpia lo suyo.
  async close(cx) {
    this.role?.close?.(cx);
  }
  render(cx) {
    return this.role ? this.role.render(cx) : div();
  }
}
