# PlayTogether

An original, no-install browser arcade for one or two people sharing a device. The catalogue launches the actual named game on the same page. The site is not an affiliate of any external game portal and does not embed its games or artwork.

- **Versus:** Neon Air Hockey, Drift District, Orbit Sumo, Neon Paddle and Green Light Duel.
- **Co-op:** Rooftop Relay and Crystal Crew.
- **Turn-based:** Drop Four and Tic Tac Toe.
- Shared keyboard or simultaneous touch controls. Board games also support tapping the board.
- Original SVG game covers, canvas graphics, and a responsive portrait/landscape player.

## Local development

Start the static server in the repository root:

```sh
python -m http.server 8000
```

Open <http://localhost:8000>. There are no external dependencies at runtime. Cloudflare Pages serves the repository root, with no build command, from `main`.

- `index.html` / `arcade.css`: arcade and responsive player.
- `catalog.js`: game list, genre filtering and search.
- `arcade.js` / `extra-games.js`: keyboard and touch input, canvas games, restarts and game rules.
- `assets/`: independently drawn covers and site icon.

**New games:** Photon Trails is a first-to-three light-cycle duel; both players steer with WASD/arrows or their touch pads. Comet Couriers is a 60-second co-op delivery game with meteor warnings. Gem Match is a sixteen-card memory duel for touch, mouse or arrow keys and Enter.

Run the catalogue and controls regression: `python -m http.server 8769` and, in a separate shell with Python Playwright and Chromium installed, `python tests/arcade-smoke.py`. The suite includes keyboard, real browser multi-touch at 320px wide, and landscape.

**Solo games:** Pulse Runner is a one-button endless runner, Prism Breaker is a three-level brick breaker, and Skyline Stack is a precision stacking game. Each has separate touch and keyboard controls. Only each game’s numeric best score is saved on the device. Run the standalone logic checks with `node tests/solo-games.cjs` and `node tests/pulse-runner.cjs`.
