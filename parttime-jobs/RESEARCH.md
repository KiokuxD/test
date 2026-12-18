# RESEARCH — Stickman Talks style breakdown

Source: https://www.youtube.com/watch?v=RjY_D_SN4wQ — "Recapping Zohran Mamdani's First 100 Days In Office", Stickman Talks
(1920x1080 @30fps, 22:25, 1.34M views, published 2026-04-17). Sampled 2026-12-18.
Method: `video-analyzer` metadata + transcript 0:00–3:30 + 17 single frames + 2 frame bursts
(0:00–0:25, 2:10–2:40) + 1 web search. Frames viewed as 800x450 previews; preview px x2.4 = 1080p px.
Limits: downloads 403 intermittently (0:00, 8:05, 10:30 retries); no full-video motion scan; cut counts are lower bounds.

## Channel background (websearch)
- Creator interview ("Atrioc Called Me Out…"): stickman concept since 2020 (channel was "Hypotheticals"); every video animated
  by hand in **Keynote** (>100 slides per video); images and "builds" are placed one by one; uploads about twice a month.
- Description: "Stickman was drawn by yours truly." Sources shown as screenshots with courtesy captions.

## Frame evidence (single frames unless marked burst)
| t | On screen |
|---|---|
| 0:00 (burst) | Pure white. One word "Let's" in pink, bold sans, upper-left (~x 20%, y 13–24%). |
| 0:03 (burst) | Title builds word by word: "Let's recap / Zohran Mamdani's / first 100 days / in office." 4 centered lines, each word a different bright color (pink, teal, green, lime, blue, maroon, yellow, light pink, red), bold geometric sans. |
| 0:05 / 0:06 (burst) | Plain white; stickman centered, shrug pose (arms V). |
| 0:09 (burst) | Raw color news photo, centered, ~55–58% frame width, square corners, no border/shadow, no caption; faint stickman (~35% opacity) drawn on top of photo. |
| 0:12 | Same photo, same position, stickman gone. |
| 0:15 (burst) | Full-bleed B&W photo faded to ~15–20% opacity (washed toward white) with solid black stickman centered on top. |
| 0:18 (burst) | Full-bleed B&W street-sign photo (darker, ~70%) + stickman overlay centered. |
| 0:21 (burst) | Split reveal transition: left ~40% white, right 60% photo, short shard lines around stickman. |
| 0:45 / 1:30 / 6:30 | Plain white; stickman alone (shrug / hand-on-chin / arms out). No text. |
| 2:20 | NYC.gov news screenshot card (black 3px border, centered ~70% width, overflows slightly) with **ghost stickman behind it** (circle peeking above top edge, legs below), caption underneath. |
| 2:10–2:40 burst | 8 frames: think pose → same screenshot card w/ ghost stickman → stickman shrug → ~2.5x zoom close-up (hand on chin) → ~2.7x zoomed, tilted stickman → news screenshot (Spectrum NY1) card + caption → zoomed tilted pose. |
| 3:10 | Plain white; stickman centered, hands-on-hips "diamond" pose. |
| 3:40 | NYC.gov screenshot card, black border, centered; monospace caption below: "Screenshot courtesy of NYC.gov. Link in my sources." |
| 5:10 | Stickman centered; upper-left annotation cluster: 3 small black monospace labels ("More bus lanes", "Fewer stops clogged", "Priority signals") with thin straight leader lines converging on big blue bold sans "Fast and Free" (above head). |
| 7:00 | Split screen: photo left (P.C. Richard storefront) fading through white gradient into right half; stickman sits on white right half. |
| 8:00 | Cropped screenshot card (Google results), black border, caption partially clipped ("Screenshot courtesy of Goog…"). |
| 10:30 | Stickman centered (chin pose) + green monospace bold 4-line correction note pinned top-right (x 55–100%), slightly overflowing right edge. |
| 12:00 | Full-bleed color photo (Seattle skyline) + thin black stickman overlaid dead center, no border/caption. |
| 14:00 | Stickman centered; green bold monospace quote "Disgraceful and criminal" centered directly above head (~y 22%). |
| 16:00 | Zoom punch-in ~2.3x: stickman hand-on-chin close-up, head circle ~165px preview (vs 73px normal), thick strokes (~9px preview), off-center right. |
| 18:00 | Full-bleed photo (snow-buried car) + stickman overlay centered. |
| 20:30 | Plain white; stickman centered, arms out. |

## Findings (mapped to asked questions)
**Canvas / background**
- Flat pure white (#FFFFFF) everywhere; no textures, grids, frames, gradients except wash-to-white photo fades.
- Single-subject, dead-center composition: stickman at x=50%, ~31% empty space top and bottom; photos and screenshot cards centered.
- Color appears only as accent: colored title words, green quote/correction text, blue hero keyword, red "?" (0:45).

**Character**
- Thin hand-drawn black line; measured ~2.5–3px stroke at 800px preview (~6–7px at 1080p) on a ~170px-tall figure.
- Proportions: big circle head (diameter ~72–75px preview = ~43% of total height), short single-line torso, two straight-line arms, two
  straight-line legs; no neck, no hands/feet, no face features (zero facial expression; emotion carried by pose + color annotation, e.g. red "?").
- Normal figure: ~38% of frame height (~410px at 1080p), horizontally centered, vertically centered. Overlay-on-photo variant ~36%.
- Pose library is small and held static per beat: shrug, arms out, hand-on-chin thinking, hands-on-hips, pointing. Pose changes on cuts.
- Exceptions are comic punch-ins: 2.3–2.7x zoom close-up (cropped) and occasional rotation (tilted ~20° at ~2:29).

**Real photos**
- Style A — raw photo floating on white: centered rectangle, ~59% width x 68% height (3:2), sharp corners, no border, no shadow, no caption (0:12).
- Style B — screenshot card: thin black border (~2–3px preview = ~5–7px at 1080p), square corners, no shadow, 55–85% width, centered;
  bold monospace source caption directly below, centered, 1–2 lines ("Screenshot courtesy of NYC.gov. Link in my sources.").
- Style C — full-bleed photo (color or B&W), sometimes faded to 15–20% opacity; stickman drawn on top, centered.
- Style D — split screen: photo left / white right with soft gradient seam; stickman on the white side (7:00), or wipe reveal (0:21).
- Ghost layering: half-transparent stickman on top of photo (0:09) or behind a screenshot card (2:20).
- Entries/exits are hard cuts (no animated photo slides observed); state changes happen by cut, fade-to-white, or white wipe.

**Text**
- Very sparse. Typical beat carries 0–1 text element; most stickman-only frames have zero text.
- Fonts: bold monospace for annotations, quotes, captions, source credits; bold geometric sans only for the colored intro title and big keyword.
- Sizes (1080p approx): captions/annotations 26–32px; quote 62px; hero keyword 72px; colored title 96–106px. Color: black, green, blue, red, multi-color (title).
- Layout: centered above head (quotes), upper-left label cluster with thin leader lines to a large keyword (5:10), top-right note block (10:30), below cards (captions).
- Around 2–8 words per text element; no bullet lists, no panels, no icons.

**Editing rhythm**
- Intro (0:00–0:25 burst, 3.1s spacing): every sampled frame differs; title builds words 0:00–0:05, stickman 0:05–0:08, photo 0:09–0:14, washed full-bleed 0:15, full-bleed 0:18, split wipe 0:21 → roughly 2–4s per visual beat.
- Body (2:10–2:40 burst): 4+ distinct visuals in ~12s (stickman, screenshot, stickman, zoom-in, zoom-in) → ~2–4s per beat, faster in punchline runs.
- Cuts are hard (slide-to-slide in Keynote). Motion inside a beat: word-by-word appear, ghost fade, wash-to-white, zoom punch-in, rotation. No continuous loop/wobble: figure is frozen until next beat.
- Palette of moves is small and repeats: stickman pose → photo card → full-bleed photo + overlay → zoom close-up.

**Subtitles**
- None. Zero burned-in captions/subtitles across all sampled frames; narration carries meaning and on-screen text is annotation only.
- Our SPEC's dark subtitle bar (168px) is our own addition per brief; it does not exist in the reference.

## Deltas vs our SPEC (apply in storyboard)
- Reference white is pure #FFFFFF; SPEC paper #FAF8F4 (slightly warm) — keep SPEC palette, it reads the same at video scale.
- Reference has no facial expressions; SPEC adds `expr` (happy/neutral/thinking) — keep SPEC API, rely on pose first, expression as small accent.
- Reference cuts ~2–4s; SPEC shots are 3–5s (speech-weighted here: 2.3–7.8s). Acceptable: calmer, still on-beat.
- Reference stickman is dead-center, huge whitespace; SPEC uses side-by-side keyword + char + photo (more content per frame because we have
  photos + subtitles). Borrow: sparse per-shot text (1 keyword + 1 small note + 1 caption), hard cuts, single slow push, punch-in on key beats,
  monospace-style captions feel, curved/colored annotation only where it adds a beat ("?"/"!" hatch).
- Reference has no subtitles; SPEC keeps #subs bar (speaker chip + active line + next-line preview).

## Source links
- Video: https://www.youtube.com/watch?v=RjY_D_SN4wQ
- Channel: https://www.youtube.com/@stickmantalks1
- Creator process interview: https://www.youtube.com/watch?v=ie_rt1qcex4
