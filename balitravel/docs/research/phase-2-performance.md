# Phase 2 performance and Phase 1/editor regression

Run completed: 2026-11-18 10:02:36–10:03:48 UTC. Full raw measurements: [`phase-2-performance.json`](phase-2-performance.json).

## Method

- Standalone Playwright from `D:/OpenCode/node_modules/playwright`, Chrome headless with `--force-device-scale-factor=1 --high-dpi-support=1`; separate contexts from the shared MCP browser.
- Server: `http://localhost:4173/`. Requested and actual viewport sizes are recorded separately.
- Native `window.scrollTo({behavior:'instant'})` moves document scroll through three forward/reverse cycles between 80% and 100% of the scroll-stage range. Existing Lenis/GSAP/ScrollTrigger remains running. No extra animation driver is installed.
- A bounded rAF sampler records callback timestamp deltas. These indicate scheduling cadence in this headless environment; they do not establish display refresh rate, paint/compositing duration, or a guarantee of 60 fps. Counts above 16.7 ms are contextual only; counts above 25 ms are also reported.
- A temporary wrapper times only synchronous execution of the exposed `Balitravel.detail.update(progress)` using `performance.now()`. Waiting for rAF, page settling and Playwright transport is excluded from controller costs. The original method is restored in `finally`; the bounded sampler ends before editor/reduced-motion checks.
- Cold entry is included in controller samples. No CPU throttling is applied; CPU model and browser version are recorded. Source hashes bracket the run because the main session may edit fitting code concurrently.
- Lifecycle snapshots include district tween count, globally active GSAP tweens, Phase 1 float status and ScrollTrigger count. Two ScrollTriggers are expected throughout.

## Scope and limitations

The run checks Phase 1 hover/tag state, scroll forward/reverse, float at 82–85% and suspension after 86%, initial and toggled reduced motion, and editor drag/resize/Undo/save/reload/normal-route isolation. Phase 1 hover events are dispatched directly to the province, so tag state is verified without claiming pointer hit-test coverage. Editor drag/resize use browser mouse input.

Source currently uses automatic scroll entry/reverse exit, with no enter/Back button; legacy handoff button checks do not apply. Reduced-motion acceptance here concerns detail tween count; Phase 1 has separate existing motion behavior.

## Results

Chrome `157.0.8103.79`, Windows `10.0.26300`, Intel i5-11400H (12 logical CPUs, 23.71 GiB RAM reported). Requested viewport equaled actual viewport at both 1440×900 and 390×844, DPR 1. Source hashes were identical at start/end of this run (`sourceStable: true`). This identifies the tested source snapshot even if the main session has since changed files.

| Viewport | rAF delta median / p95 / max | Deltas >25 ms | `detail.update()` median / p95 / max | Calls |
|---|---:|---:|---:|---:|
| 1440×900 | 7.0 / 20.9 / 83.5 ms | 7 / 1,265 | 0.60 / 1.00 / 2.50 ms | 1,205 |
| 390×844 | 6.9 / 7.1 / 62.6 ms | 2 / 1,265 | 0.50 / 0.80 / 1.80 ms | 1,264 |

Across three 80↔100% cycles per viewport, camera progress reached 0.9993 desktop and 0.9994 mobile. `detail.update()` had zero samples >16.7 or >25 ms. There were always 2 ScrollTriggers, renderer active tween count returned to 0, and source registration reported max errors around 1e-12 CSS px. The p95/max rAF delays are scheduling observations in headless Chrome; they are not proof of paint smoothness or a 60 fps result. This run had no CPU throttling, and the rAF probe itself adds work.

Phase 1 hover passed on `#VN-12`: tag “Hà Nội”, lift 10; leave returned lift to 0 and hid the tag. At progress 0.82/0.85, float remained active; after crossing into detail at about 0.87 it stopped. Reverse to 0 restored the original viewBox, hid detail, cleared lift/bob and returned to two ScrollTriggers. No horizontal overflow was detected.

The editor happy path passed at both widths: opt-in panel present, drag (+35,+20), Undo restored origin, southeast resize changed scale to 1.051 desktop / 1.083 mobile, Save stored the correct desktop/mobile bucket, reload restored the draft, and switching to Detail set `#heading-question[aria-hidden]` to `false`. Opening the normal route after save showed no editor panel and no saved transform applied.

Reduced motion was tested both as an initial preference and toggled while detail was open. Focus activated district `bac-lieu` at lift 2.5 with active detail tween count 0. On restoring no-preference, the focused district cleared immediately and active count remained 0. Initial reduced-motion showed the focused district directly, without an active tween.

No browser console errors, failed requests or HTTP errors were recorded. Hover was exercised by DOM `mouseenter`/`mouseleave` dispatch; it verifies event-driven state and tag content, not native pointer hit testing. Editor drag/resize used mouse input. Browser was headless, so OS compositor, physical display refresh, GPU acceleration and real-device touch behavior remain unverified.

### Finding: detail idle has no active district by default

At scroll progress 1, both viewports reported `P2_OVERVIEW_IDLE`, panel visible, but `districtId: null`, zero cap/wall path length, and `wallVisible: false`. Focusing a district then mounted it as active at lift 2.5. This matches the current implementation where districts are activated by focus/hover/click, but means an untouched default detail view contains no elevated district. Handoff calls out the need for one active district, while the runtime behavior observed here does not provide one automatically; confirm against the agreed interaction spec before treating this as an acceptance defect.

## Reproduction

The ephemeral standalone script was `D:/cache/temp/opencode/balitravel-performance.cjs` and wrote the raw result before copying it here. No application, test, or dependency files were changed by this run.
