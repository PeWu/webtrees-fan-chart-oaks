# Webtrees Fan Chart (`webtrees-fan-chart-oaks`)

Offline [OAKS v1](https://github.com/PeWu/oaks) ancestor and descendant fan chart plugin ported from [magicsunday/webtrees-fan-chart](https://github.com/magicsunday/webtrees-fan-chart) (GPL-3.0-or-later, Copyright © Rico Sonntag).

![Webtrees Fan Chart screenshot](assets/screenshot.png)

## Plugin Manifest

```text
https://pewu.github.io/webtrees-fan-chart-oaks/v0.1.0/manifest.json
```

## Features

- 180°–360° radial ancestor fan chart across 2–10 generations
- Optional lower descendant sector displaying the root person's partners and children
- Concentric marriage date arcs between parent couples and partners
- Family branch HSL color gradients or sex-based colors, with empty segments hidden by default
- Circular portraits inside arcs, optional birth/death places, curved inner-ring and radial outer-ring labels
- Animated cross-fade re-centering on double-click, right-click detail tooltip, wheel zoom & drag pan
- English, Polish, and German localization, light/dark themes, and standalone SVG, PNG, and printable HTML exports

## Development

```bash
pnpm install
pnpm dev
pnpm test
pnpm build
pnpm validate
```

## License

GNU General Public License v3.0 or later (`GPL-3.0-or-later`) — see [LICENSE](LICENSE). Original chart engine Copyright © Rico Sonntag ([magicsunday/webtrees-fan-chart](https://github.com/magicsunday/webtrees-fan-chart)).
