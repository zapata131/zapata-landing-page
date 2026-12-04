# zapata131.com

Source for [zapata131.com](https://zapata131.com), the personal page of José Luis Zapata: technical writer at
Google, former researcher in complex networks, board game person.

[![FTP Deploy](https://github.com/zapata131/zapata-landing-page/workflows/FTP%20Deploy/badge.svg)](https://github.com/zapata131/zapata-landing-page/actions/workflows/.deploy.yml)

![Screenshot of zapata131.com](assets/og.png)

## What's here

```text
index.html      English page
es/index.html   Spanish page (shares styles.css and script.js)
404.html        "Page not found" as a ZapataOS crash screen (self-contained, absolute paths)
styles.css      Layout and the Dracula/Alucard palette
script.js       Theme toggle, the random quote in the footer, the attractor, and a note in the console
assets/         Open Graph image, the Lorenz attractor drawing, and the self-hosted fonts
desktop/        ZapataOS, a fake retro desktop linked from the footer
icons/          Favicon (SVG and ICO) and the Apple touch icon
```

Plain HTML, CSS, and JavaScript. No build step.

## Run it locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` straight from disk mostly works, but the CSS mask that draws
the attractor needs a server.

## Details worth knowing

- **Theme.** The page follows the system light/dark setting. The footer button overrides it and stores the
  choice in `localStorage` only when it differs from the system, so pressing it again goes back to following
  the system.
- **Languages.** Edit both `index.html` and `es/index.html` when content changes. They point to each other with
  `hreflang` links. The deploy fails if the two pages have a different number of list items in any section or
  link to different URLs; run `python3 .github/check-sync.py` to check before pushing.
- **Fonts.** Fira Code (and Inter in ZapataOS) are served from `assets/`, not from Google Fonts,
  so visiting the page sends no requests to third parties.
- **Page transitions.** Going between English and Spanish, or back from ZapataOS, cross-fades. Booting ZapataOS
  collapses the page like a CRT switching off (`desktop/styles.css`). Chrome, Edge and Safari 18.2+; other
  browsers and reduced motion get a normal page load.
- **Console.** Opening DevTools on the home page prints the attractor in Braille dots and a link to this repo.
- **The drawing.** `assets/lorenz.svg` is the x–z projection of a Lorenz attractor (σ = 10, ρ = 28, β = 8/3),
  the system used in the 2013 negative-couplings paper. `script.js` replaces it with a canvas that integrates
  the system in 3D and spins it slowly; you can drag it to turn it. On top of it runs a network of six coupled
  Lorenz systems (a ring plus its three diagonals), drawn as points joined by their edges. The coupling `c`
  ramps from 0 to 2, they synchronize and the graph shrinks to one point; after a while the coupling switches
  off and they drift apart. Clicking the drawing switches it too.
  With reduced motion or no JavaScript, the static SVG (a CSS mask in the accent color) stays.
- **ZapataOS.** The green button in the header boots it (boot screen once per session; any key skips).
  Apps: Identity, B-Sides, Research, Lorenz (3D attractor with a ρ slider), Dice (2d6 with a Catan
  histogram, 1d6, 3d6, 1d20), Network, Terminal, Trash.
  Yellow button or double-click on a title bar rolls a window up, Esc closes it, View > Clean Up Windows
  resets the layout. The terminal has history, Tab completion, `open <app>`, `roll 3d6`, `lorenz 20` and a
  few jokes; try `help`. Windows stack on phones.
- **Icons.** Contact icons (and every icon in ZapataOS) are inline SVGs from [Font Awesome Free](https://fontawesome.com/license/free)
  (CC BY 4.0).

## Deploy

Every push to `master` runs [.github/workflows/.deploy.yml](.github/workflows/.deploy.yml), which uploads the
site over FTP. Work on a branch if you don't want changes to go live.

## License

MIT. Started as a fork of [madzadev/landing-page](https://github.com/madzadev/landing-page).
