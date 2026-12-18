# Student Part-Time Jobs — 2D Explainer & Teleprompter

A `1920×1080` minimal 2D stickman explainer and live presentation teleprompter for a 4-speaker English speaking presentation (**6:10 / 370 000 ms**).

## Speakers & Timeline

| # | Time | Duration | Speaker | Job |
|---|---|---|---|---|
| 1 | `0:00 – 0:06` | 6 s | Group Presentation | Introduction (4 speakers · 4 jobs) |
| 2 | `0:06 – 1:36` | 90 s | Nguyễn Minh Trí | Dog Walker |
| 3 | `1:36 – 3:06` | 90 s | Nguyễn Phúc Khang | Teaching Assistant |
| 4 | `3:06 – 4:36` | 90 s | Trịnh Trúc Phương | Product Consultant |
| 5 | `4:36 – 6:06` | 90 s | Huỳnh Trần Thùy Anh | Waitress |
| 6 | `6:06 – 6:10` | 4 s | All four speakers | Thank you & Questions |

Each speaker follows the same 5-part structure (~180 words / ~90 s): **Hello + job → what it is → main duties → skills needed → benefits** (see [SCRIPT.md](SCRIPT.md)).

## Running & Presenting

Open `index.html` directly in a modern browser (or serve the folder over HTTP).

### URL Parameters
- `?t=<seconds>` — Start paused at a specific timestamp (e.g. `index.html?t=96`).
- `?tele=0` — Hide the bottom teleprompter bar and expand scenes to full height.
- `?render=1` — Headless render mode (hides `#topbar`, exposes `window.__seek(ms)`, `window.__duration`, `window.__ready`).

### Keyboard Shortcuts
| Key | Action |
|---|---|
| `Space` | Play / Pause (or advance to next scene when paused in Hold mode) |
| `←` / `→` | Jump to previous / next scene (`Shift + ←` / `→` for ±1 s) |
| `1` – `6` | Jump directly to scene 1–6 |
| `E` | Toggle **Hold** mode (pauses at the end of each scene for live speaking) |
| `L` | Toggle **Loop** |
| `T` | Toggle bottom teleprompter bar |
| `H` | Hide / show top control bar |
| `F` | Toggle fullscreen |
| `R` | Restart from `00:00` |

## Project Structure

- `index.html` — Stage container (`1920×1080`), intro/outro scenes, teleprompter bar (`#subs`), preview controls (`#topbar`)
- `styles/explainer.css` — Complete stylesheet (tokens, Be Vietnam Pro `@font-face`, scene/shot layouts, curtain wipe, teleprompter, topbar)
- `app.js` — `370 000 ms` deterministic timeline (`renderAt(ms)`), scene hydration for all 4 speakers, proportional cue timing (`buildParts`), and player controls
- `chars.js` — Hand-drawn SVG stickman generator (`window.STICKMAN.svg(id, pose, expr)`)
- `SCRIPT.md` — Spoken script (v3) and pronunciation guide
- `SPEC.md` — Technical and DOM specification
- `assets/BeVietnamPro-*.ttf` — Be Vietnam Pro font files (`400`–`900`)
- `assets/photos/` — Supporting photos and `manifest.json`
- `scripts/shots.mjs` — Playwright screenshot capture helper
- `scripts/render.mjs` — Playwright + `ffmpeg` MP4 export script (note: `DURATION_MS` in `render.mjs` should be set to `370000` before exporting the full 6:10 video)
