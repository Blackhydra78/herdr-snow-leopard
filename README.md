# Snow Leopard 2009 for Herdr

A layout for the [Herdr](https://herdr.dev) desktop app that looks like a Mac from 2009: menu bar, glass Dock, genie effect, Solitaire and the Flurry screen saver.

![Preview](preview.png)

## Install

In an agent inside Herdr:

> Add the layout at https://github.com/Blackhydra78/herdr-snow-leopard

Then, for the real Flurry (needs Apple's Command Line Tools):

```sh
~/.config/herdr-app/mods/snow-leopard/flurry/compilar.sh
```

`ctrl-shift-l` switches between layouts. macOS only. The interface is in English; Spanish is a layout option (Language).

[RECIPE.md](RECIPE.md) says what each part does, which programs it runs, and what to watch out for.

## Wallpaper

Aurora and Aqua are drawn by `arte.py`. Apple's own wallpaper is not included, because it is Apple's. For personal use, put your copy in `mods/snow-leopard/img/` and change the root `background` in `layouts/snow-leopard.json`.

## Credits

- Flurry by Calum Robinson, BSD license: [calumr/flurry](https://github.com/calumr/flurry). See `mods/snow-leopard/flurry/LICENCIA.txt`.
- Solitaire: `mods/snow-leopard/solitario.js` is adapted from the Windows 98 layout that ships with [Herdr](https://github.com/herdrdev/herdr-app), Apache License 2.0. See `LICENSE-APACHE`. The cards are drawn for this layout by `naipes.py`.

Everything else is MIT. Not affiliated with Apple; Mac OS X and Snow Leopard are its trademarks.
