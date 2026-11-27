# PlayTogether

An original, no-install browser arcade for two people sharing one device. The catalogue launches the actual named game on the same page. The site is not an affiliate of any external game portal and does not embed its games or artwork.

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
