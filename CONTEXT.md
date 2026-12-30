# Project context: zapata131.com

Personal page for **José Luis Zapata** (zapata131). Technical writer at Google in Munich, from Mexico.
Former professor and researcher at the Universidad de Guadalajara (synchronization of complex networks).

## Content

- **Work**: Chrome for Developers author page, https://developer.chrome.com/authors/zapata
- **Writing**: BufferBuffer (bufferbuffer.com), technicalwriting.link (repo `tw-links`)
- **Projects**: el Meeple (elmeeple.com, board game price comparator for Mexico, with La Matatena),
  MTTN AutoSubs and MTTN PaperCraft Studio (github.com/la-matatena, DaVinci Resolve tools),
  Shelf Shuffler (`shelf-shuffle`), Board Game Challenge Tracker (`boardgame-challenge-tracker`, 3D-printable
  OpenSCAD board for 10x10/5x5 challenges), Bell & Bar (zapata131.github.io/bell-and-bar, repo `bell-and-bar`,
  offline workout tracker PWA), La Matatena
- **Research**:
  - Solís-Perales, Zapata, Obregón-Pulido. "Synchronization in Time-Varying and Evolving Complex Networks."
    *Mathematics* 8(11), 1939, 2020. doi:10.3390/math8111939
  - Solís-Perales, Zapata. "Synchronization of Complex Networks with Negative Couplings." PHYSCON 2013.
  - Simulations: `simulation-chaotic-systems-negative-couplings`, `simulation-synchronization-network-inhibitory-neurons`
- **Contact**: joseluis@zapata131.com, GitHub, LinkedIn, Bluesky (`@zapata131.com`, verified with a `_atproto` TXT record in Neubox DNS), Instagram

## Design

- Dracula palette in dark mode, Alucard (Dracula's light variant) in light mode.
- Everything in Fira Code, so the jump to ZapataOS feels like the same machine.
- Fits one laptop screen: two-column grid of sections, one-line descriptions, icons for contact links.
- A green "boot ZapataOS" button in the header is the way into `desktop/`.
- One drawing: a Lorenz attractor (`assets/lorenz.svg`) used as a CSS mask, in purple. With JS it becomes a 3D
  canvas with six coupled Lorenz systems on it that synchronize and desynchronize (nodes pink, edges cyan).
  Hovering or focusing it shows a tooltip (`.lorenz-tip`) saying what it is and why it's there.
- Follows the system color scheme; footer button overrides it (`<meta name="color-scheme">` + `localStorage`).
- Contact icons are inline SVGs from Font Awesome Free (CC BY 4.0), no icon font anywhere, ZapataOS included.
- Fonts are self-hosted in `assets/fonts/` (no Google Fonts: the server is in Germany, visitors' IPs stay here).
- Favicon: the attractor in purple on a Dracula tile (`icons/favicon.svg`, `favicon.ico`, `apple-touch-icon.png`).
- 404: `404.html`, a ZapataOS crash screen (`STOP: 0x00000194`, 0x194 = 404).

## Hosting

zapata131.com shares its web root with the BufferBuffer WordPress install. Don't deploy `robots.txt`,
`sitemap.xml`, `.htaccess` or a root `favicon.ico`: they would replace BufferBuffer's. Unknown URLs are
currently answered by WordPress, so `404.html` only shows up once the host routes zapata131.com 404s to it.

## Writing rules

Copy is checked with the `unslop` skill. Plain, specific sentences; facts over adjectives; no hype words.
Keep English (`index.html`) and Spanish (`es/index.html`) in sync.
