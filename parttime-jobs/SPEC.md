# SPEC — "Student Part-Time Jobs" 2D Explainer & Teleprompter (English, 6:10)

## Goal
A clean **minimal 2D explainer** and live presentation teleprompter (`4 speakers × 4 jobs`, **6:10 / 370 000 ms**):
- **Reference style**: *Stickman Talks* — light paper canvas, hand-drawn black ink stickman characters (`chars.js`), sparse on-screen keywords, real photos as proof/examples, deterministic hard cuts with subtle shot zoom/pan, and a bottom teleprompter/subtitle bar.
- **Resolution & determinism**: `1920×1080` logical `#stage`, rendered deterministically by `app.js` `renderAt(ms)` (no CSS animations or transitions on scene content; JS drives all opacity, transforms, and curtain wipes).
- **Language**: Everything in the video is English; presenter names keep Vietnamese spelling/diacritics.
- **Script source**: `SCRIPT.md` (v3, ~180 words / ~90 s per speaker, 5-part structure: *Hello + job → what it is → main duties → skills needed → benefits*).

## Presenters & Timeline (`DUR = 370000` ms)
| # | Scene ID | Time | Duration | Speaker | Accent | Job / Topic |
|---|---|---|---|---|---|---|
| 1 | `intro` (`#sc-intro`) | `0:00 – 0:06` (`0 – 6000`) | 6 s | Group Presentation | `#FF5A36` | 4 speakers · 4 jobs |
| 2 | `tri` (`#sc-tri`) | `0:06 – 1:36` (`6000 – 96000`) | 90 s | Nguyễn Minh Trí (Speaker 1) | `#2563EB` | Dog Walker |
| 3 | `khang` (`#sc-khang`) | `1:36 – 3:06` (`96000 – 186000`) | 90 s | Nguyễn Phúc Khang (Speaker 2) | `#F0642D` | Teaching Assistant |
| 4 | `phuong` (`#sc-phuong`) | `3:06 – 4:36` (`186000 – 276000`) | 90 s | Trịnh Trúc Phương (Speaker 3) | `#C2255C` | Product Consultant |
| 5 | `anh` (`#sc-anh`) | `4:36 – 6:06` (`276000 – 366000`) | 90 s | Huỳnh Trần Thùy Anh (Speaker 4) | `#0F8B8D` | Waitress |
| 6 | `outro` (`#sc-outro`) | `6:06 – 6:10` (`366000 – 370000`) | 4 s | All four speakers | `#FF5A36` | Thank you & Questions |

## Visual System (`styles/explainer.css`)
- **Palette**:
  - `--paper`: `#FAF8F4` (with subtle `28px × 28px` dot grid on `#stage`)
  - `--ink`: `#14161A`
  - `--muted`: `#5C6470`
  - `--line`: `#E4E0D8`
  - `--white`: `#FFFFFF`
  - `--yellow`: `#FFD43B` (marker highlight `.mark`)
  - `--coral`: `#FF5A36` (primary accent)
  - Speaker accents: `--tri: #2563EB`, `--khang: #F0642D`, `--phuong: #C2255C`, `--anh: #0F8B8D`
- **Typography**: `Be Vietnam Pro` (`assets/BeVietnamPro-{Regular,Medium,SemiBold,Bold,ExtraBold,Black}.ttf`, weights `400`–`900`). Headlines `800`–`900` with tight `-0.035em` tracking.
- **Cards & borders**: `2px solid #14161A`, rounded corners (`14px`–`20px`), crisp offset shadows (`4px 4px 0` / `6px 7px 0 #14161A`).
- **Bottom teleprompter bar (`#subs`)**: `168px` height (`bottom: 0`, `z-index: 60`), `#14161A` background, 3-column grid (`305px minmax(0, 1fr) 420px`) with `.sub-meta` (`--hc` dot, `#sub-speaker`, `#sub-role`, `#sub-line`), `.sub-main` (`#sub-active`), and `.sub-side` (`#sub-next-label`, `#sub-next`). Scenes and `#curtain` occupy the top `912px` (`bottom: 168px`), or full `1080px` when `html.no-tele` is active.

## Stage DOM & Scene Architecture
```html
<div id="stage">
  <main id="scenes">
    <section class="scene scene-intro" id="sc-intro" data-scene="intro">…</section>
    <section class="scene job-scene" id="sc-tri" data-scene="tri" style="--hc:#2563EB"></section>
    <section class="scene job-scene" id="sc-khang" data-scene="khang" style="--hc:#F0642D"></section>
    <section class="scene job-scene" id="sc-phuong" data-scene="phuong" style="--hc:#C2255C"></section>
    <section class="scene job-scene" id="sc-anh" data-scene="anh" style="--hc:#0F8B8D"></section>
    <section class="scene scene-outro" id="sc-outro" data-scene="outro">…</section>
  </main>
  <div id="curtain" aria-hidden="true"><i></i><i></i><i></i></div>
  <footer id="subs" style="--hc:#FF5A36" aria-live="polite">…</footer>
</div>
<header id="topbar" aria-label="Preview controls">…</header>
```

### Intro (`#sc-intro`) & Outro (`#sc-outro`)
- **Intro**: `.intro-head` (`.kicker`, `.display` "Student Part-Time Jobs", `.lede` "Four speakers. Four real part-time jobs.") + `.hosts` 4-column grid of `.host-card[data-host]` with speaker number, job pill, stickman character (`holdLeash`, `holdBook`, `holdProduct`, `holdTray`), full name, and role subtitle.
- **Outro**: `.outro-head` (`.kicker` "THANK YOU", `.display` "Thanks for listening!", `.outro-line`) + `.outro-hosts` 4-column grid of `.outro-host[data-host]` with stickman character (`wave`, `point`, `wave`, `thumbsUp`), name, and job title.

### Hydrated Job Scenes (`hydrateJobScene` in `app.js`)
Each of the 4 speaker scenes (`tri`, `khang`, `phuong`, `anh`) is hydrated by `app.js` with a persistent `.speaker-chip` (`SPEAKER 01 · NGUYỄN MINH TRÍ`, etc.) and **12 shots** across 3 shot templates:
1. **`shot--title`** (1 shot per speaker): `.scene-head` (`.kicker`, `.display`, `.scene-sub`), `.photo-card.ph-a`, `.char.char-a`, `.keyword.kw-a` pill.
2. **`shot--duties`** (4 shots per speaker): `.scene-head` (`.section-pill` "02 · MAIN RESPONSIBILITIES", `.display` `dutiesTitle`), 4-item `.duty-list` (`.duty-item.on` highlights the active duty `0`–`3`), `.photo-card.ph-a`, `.char.char-a`, `.keyword.kw-a` badge.
3. **`shot--focus`** (7 shots per speaker — *What it is* ×1, *Qualities & skills* ×3, *Benefits* ×3): `.scene-head` (`.section-pill` `tag`, `.display` `head`), `.char.char-a`, `.keyword.kw-a`, `.shot-note`, `.photo-card.ph-a`.

### Subtitle Cues & Motion
- **Cues**: `buildParts(cues)` computes proportional normalized cue timestamps (`at` in `0..1`) from each cue's word count (`tri`: 12 cues, `khang`: 12 cues, `phuong`: 11 cues, `anh`: 11 cues; `intro` & `outro`: 1 cue each).
- **Motion**:
  - Active shot gets a subtle deterministic Ken Burns scale/pan (`scale(1.012 → 1.042)` with alternating horizontal drift).
  - `[data-r]` elements use `applyReveal` (`easeOutCubic`), `[data-pop]` elements use `applyPop` (`easeOutBack`), and `.speaker-chip` fades in at scene start.
  - `#curtain` runs a 3-bar wipe (`#14161A`, `#FF5A36`, `#FFD43B`) across scene boundaries (`WIPE_HALF = 340` ms).

## Characters (`chars.js`)
- Exposes `window.STICKMAN = { ids: ['tri', 'khang', 'phuong', 'anh'], INFO, svg }`.
- `STICKMAN.svg(id, pose, expr)` returns an inline SVG (`viewBox="0 0 240 360"`).
- **Expressions**: `happy`, `neutral`, `surprised`, `thinking`.
- **Common poses**: `stand`, `walk`, `point`, `wave`, `thumbsUp`, `think`.
- **Character-specific poses**:
  - `tri`: `holdLeash`
  - `khang`: `holdLeash`, `bend`, `holdPhone`, `holdBook`, `checkList`, `gradePaper`
  - `phuong`: `hug`, `observe`, `holdClock`, `holdProduct`, `greet`, `tidy`
  - `anh`: `coin`, `holdClock`, `stretch`, `holdTray`, `takeOrder`, `wipeTable`

## Preview Controls, Shortcuts & URL Parameters
- **URL parameters**:
  - `?render=1`: adds `html.render`, hides `#topbar`, exposes `window.__seek(ms)`, `window.__duration`, `window.__ready`.
  - `?tele=0`: adds `html.no-tele`, hides `#subs` and expands `.scene` / `#curtain` to `bottom: 0`.
  - `?t=<seconds>`: opens paused at `<seconds> * 1000` ms.
- **Topbar (`#topbar`)**: `#btn-restart`, `#btn-prev`, `#btn-play`, `#btn-next`, `#tb-progress` (6 clickable `.seg` scene bars), `#tc-now`, `#btn-loop`, `#btn-hold`, `#btn-full`, `#btn-hide`. Auto-hides after `2600` ms of inactivity while playing (`body.idle`).
- **Keyboard shortcuts**:
  - `Space`: Play / Pause (or advance when paused in `Hold` mode)
  - `←` / `→`: Previous / Next scene (`Shift+←` / `Shift+→`: ±1 s)
  - `1`–`6`: Jump to scene 1–6
  - `R`: Restart (`00:00`)
  - `L`: Toggle Loop
  - `E`: Toggle Hold (pauses at the end of each scene for live speaking)
  - `T`: Toggle teleprompter bar (`html.no-tele`)
  - `H`: Hide / show `#topbar`
  - `F`: Toggle Fullscreen

## File Layout
- `index.html` — Stage shell, intro/outro markup, teleprompter bar, preview topbar, SVG icon sprite
- `styles/explainer.css` — Complete stylesheet for stage, scenes, shots, curtain, teleprompter, and topbar
- `app.js` — Timeline (`SCENES`, `JOBS`), scene hydration, deterministic `renderAt(ms)`, player & keyboard controls
- `chars.js` — `window.STICKMAN` inline SVG character generator
- `SCRIPT.md` — Spoken script (v3) & pronunciation guide
- `SPEC.md` — Technical specification (this file)
- `README.md` — Usage and project overview
- `assets/BeVietnamPro-*.ttf` — Be Vietnam Pro font weights (`400`–`900`)
- `assets/photos/` — Job/skill/benefit photos + `manifest.json`
- `scripts/shots.mjs` & `scripts/render.mjs` — Playwright screenshot & ffmpeg MP4 export scripts
