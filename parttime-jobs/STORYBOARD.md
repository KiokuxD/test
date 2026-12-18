# STORYBOARD — "Student Part-Time Jobs" (90 s · 1920x1080 · English)

Timeline = SPEC.md (intro 0–6500 · job 6500–25500 · duties 25500–49500 · skills 49500–69000 · benefits 69000–87000 · outro 87000–90000).
Scene totals and shot counts match SPEC exactly. Cut times are **speech-weighted**: every cut lands where its subtitle phrase starts, at each speaker's pace.
Speakers: tri `#2563EB` · khang `#F0642D` · phuong `#C2255C` · anh `#0F8B8D`. All on-screen text is English; names keep Vietnamese diacritics.
Layout note: `#scenes` is the top 912px (subtitles take the bottom 168px). All "photo/char/keyword" placement below is inside that 912px band.

## Motion tokens (deterministic, no CSS animation)
| token | effect | ms |
|---|---|---|
| `cut` | `.shot` toggles `.active` (opacity 1, visibility visible) — hard cut, no fade | 0 |
| `curtain-open` | `#curtain` bars slide away (`translateY(-105% / 0 / 105%)`) | 300 |
| `curtain-close` | `#curtain` bars cover scene area (closes before each scene boundary) | 380 |
| `pop` | opacity 0→1, scale .94→1, `cubic-bezier(.2,.8,.2,1)`; photos also rotate -1.4°→0 over 320ms | 280 |
| `rise` | opacity 0→1, translateY 14px→0, ease-out | 240 |
| `slide` | opacity 0→1, translateX 18px→0 (direction = toward center), ease-out | 220 |
| `fade` | opacity 0→1 linear (captions, notes) | 200 |
| `mark` | yellow `.mark` background sweeps width 0→100% | 420 |
| `push` | active `.shot` `transform` linear over shot: scale 1.00→1.04 + pan x −8px→+8px (odd shots) or +8px→−8px (even shots); origin 50% 45% | full shot |

Rules: photo + char + keyword of a shot enter at the offsets listed (relative to shot start; first shot of a scene adds +320 after curtain-open, except intro).
Subtitle bar: `#sub-active` = phrase being spoken (holds through short gaps); `#sub-next` under "UP NEXT" = next phrase, or first phrase of next scene under "NEXT SCENE" during a scene's last phrase. `#sub-speaker`/`#sub-role`/dot use the active speaker accent.
Poses are the SPEC sets (khang: walk, holdLeash, bend, holdPhone · phuong: hug, stand, point, observe, holdClock · anh: coin, holdClock, thumbsUp, stretch, wave). tri has no SPEC pose list → uses `walk` / `stand` from the same vocabulary (flagged).

## Intro · 0–6500 · host = all four
### I0 · 0–6500 · accents per host card
- Text: kicker "A 90-SECOND EXPLAINER" · title "Student Part-Time Jobs" (`.display`, ~150px, `.mark` on "Part-Time") · lede "One job. Four speakers. Four questions."
- Hosts row (4 `.host-card[data-host]`): `tri` "01 · The job" / Nguyễn Minh Trí / "Speaker 1 · What is the job?" · `khang` "02 · Responsibilities" / Nguyễn Phúc Khang / "Speaker 2 · Main responsibilities" · `phuong` "03 · Qualities & skills" / Trịnh Trúc Phương / "Speaker 3 · Qualities & skills" · `anh` "04 · Benefits" / Huỳnh Trần Thùy Anh / "Speaker 4 · Benefits".
- Char: `tri` stand/happy · `khang` walk/happy · `phuong` stand/happy · `anh` wave/happy (all `stand`-class, ~200px tall in card).
- In: curtain-open 0–300 · kicker rise +80 · title rise +220 · mark sweep 480–900 · lede rise +900 · host cards pop 1350 / 1560 / 1770 / 1980 (stagger 210, 280ms each) · host chars rise +80 after each card · spin-free hold.
- Push: 2400–6100 content scale 1.00→1.03, origin 50% 40% · curtain-close 6120–6500.
- Sub: active "One job. Four speakers. Four questions." (0–6500) · UP NEXT "I work part-time as a dog walker" (tri dot).

## Scene 01 · Job · 6500–25500 · tri `#2563EB` · 2 shots
Persistent `.speaker-chip`: "NGUYỄN MINH TRÍ · SPEAKER 1". Curtain-open 6500–6800.
### J1 · 6500–14600 (8100) · tri #2563EB
- Text: kicker "01 · WHAT IS THE JOB?" · headline "Part-time dog walker." (left col, ~112px) · sub "Dog walking, close to home." · keyword "in my neighborhood" (64px, `.mark` on "neighborhood")
- Photo: `dog-walk.jpg` · right side (x≈1020–1824, 3:2) · caption "Neighborhood dog walk"
- Char: tri · `walk` · happy · lower-left under headline (~420px tall)
- In: curtain-open 0–300 · headline rise +320 · sub rise +440 · photo pop +420 · caption fade +560 · char rise +560 · keyword slide +4920 (on "in my neighborhood")
- Push: 1.00→1.04, pan x −8→+8 (toward photo)
- Sub: "I work part-time as a dog walker" 6500–10900 → "in my neighborhood," 11400–13500 (hold to 14600; UP NEXT "taking dogs out for walks")
### J2 · 14600–25500 (10900) · tri #2563EB
- Text: headline "While owners are busy." · sub "Walks that fit the owner's day." · keyword "at work or away" (64px, `.mark` on "away")
- Photo: `owner-busy.jpg` · left side (x≈96–900, 3:2) · caption "A busy owner's day"
- Char: tri · `stand` · neutral · lower-right (~420px tall)
- In: headline rise +40 · sub rise +140 · photo pop +60 · caption fade +200 · char rise +120 · keyword slide +8140 (on "at work or away.")
- Push: 1.00→1.04, pan x +8→−8
- Sub: "taking dogs out for walks" 16200–19300 → "while their owners are busy" 19520–22620 → "at work or away." 22740–25140 (hold to 25500; NEXT SCENE "My daily duties include picking up and dropping off the dogs on time,")

## Scene 02 · Duties · 25500–49500 · khang `#F0642D` · 5 shots
Persistent chip: "NGUYỄN PHÚC KHANG · SPEAKER 2". Left column (static for whole scene, 40% width): `.scene-head` kicker "02 · MAIN RESPONSIBILITIES" + display "A normal day." + `.duty-list`: 01 "Pick up & drop off on time" · 02 "Safe on a leash" · 03 "Exercise & bathroom breaks" · 04 "Clean up after them" · 05 "Text owners if something's unusual". `.duty-item.on` = current shot's item (accent bar + orange num; others muted). Curtain-close 25120–25500 · curtain-open 25500–25800.
### D1 · 25500–32550 (7050) · khang #F0642D · duty 01 on
- Right visual: photo `dog-walk.jpg` (right, 3:2, ~62% width) · caption "Pick-up & drop-off" · keyword overlay "On time" (~72px, top-left over photo edge, white chip + orange ink) · char khang · `walk` · happy (bottom-left of visual, in front of photo corner)
- In: head rise +320 · duty items rise +380/+440/+500/+560/+620 (stagger 60) · photo pop +340 · char rise +400 · keyword slide +360 · caption fade +480
- Push: 1.00→1.04, pan x −8→+8
- Sub: "My daily duties include picking up and dropping off the dogs on time," 25500–32400
### D2 · 32550–35800 (3250) · khang #F0642D · duty 02 on
- Right visual: photo `dog-leash.jpg` · caption "Leash on, safe" · keyword overlay "Safe & secure" · char khang · `holdLeash` · happy
- In: photo pop +50 · char rise +100 · keyword slide +50 · caption fade +180
- Push: 1.00→1.04, pan x +8→−8
- Sub: "keeping them safely on a leash," 32550–35650
### D3 · 35800–39350 (3550) · khang #F0642D · duty 03 on
- Right visual: photo `dog-play.jpg` · caption "Play & bathroom breaks" · keyword overlay "Exercise & breaks" · char khang · `walk` · happy
- In: photo pop +50 · char rise +100 · keyword slide +50 · caption fade +180
- Push: 1.00→1.04, pan x −8→+8
- Sub: "giving them enough exercise and bathroom breaks," 35800–39200
### D4 · 39350–41700 (2350) · khang #F0642D · duty 04 on
- Right visual: photo `clean-up.jpg` · caption "Clean up after them" · keyword overlay "Clean up" · char khang · `bend` · neutral
- In: photo pop +40 · char rise +80 · keyword slide +40 · caption fade +160
- Push: 1.00→1.04, pan x +8→−8
- Sub: "cleaning up after them," 39350–41550
### D5 · 41700–49500 (7800) · khang #F0642D · duty 05 on
- Right visual: photo `text-owner.jpg` · caption "Quick text to the owner" · keyword overlay "Text the owners" · char khang · `holdPhone` · happy
- In: photo pop +50 · char rise +100 · keyword slide +50 · caption fade +180
- Push (two-step): 1.00→1.02 at 45600, 1.02→1.04 at 49500; pan x −8→+8
- Sub: "and texting the owners" 41700–43800 → "if I notice anything unusual about their health or behavior." 43880–48800 (hold; curtain-close 49120–49500; NEXT SCENE "To do this job well, I need to love animals,")

## Scene 03 · Skills · 49500–69000 · phuong `#C2255C` · 5 shots
Persistent chip "TRỊNH TRÚC PHƯƠNG · SPEAKER 3" + persistent `.scene-head` kicker "03 · QUALITIES & SKILLS" + display "What it takes." (enters once at 49500: head rise +320). Curtain-close 49120–49500 · open 49500–49800. Each shot: char left-center, keyword big right-top, note under keyword, photo right/bottom.
### S1 · 49500–54600 (5100) · phuong #C2255C
- Text: keyword "Love animals" (~92px) · note "Every walk starts with care." · caption "Happy dogs, happy walks"
- Photo: `love-animals.jpg` · right · Char: phuong · `hug` · happy
- In: keyword slide +320 · note fade +440 · char rise +380 · photo pop +420 · caption fade +560
- Push: 1.00→1.04, pan x −8→+8
- Sub: "To do this job well, I need to love animals," 49500–54600
### S2 · 54600–57150 (2550) · phuong #C2255C
- Text: keyword "Patient & reliable" · note "Show up, on time, every time." · caption "Reliable, every single day"
- Photo: `reliable.jpg` · Char: phuong · `stand` · happy
- In: keyword slide +40 · note fade +140 · char rise +90 · photo pop +40 · caption fade +180
- Push: 1.00→1.04, pan x +8→−8
- Sub: "stay patient and reliable," 54750–57150
### S3 · 57150–61700 (4550) · phuong #C2255C
- Text: keyword "Sharp eye" · note "Watch traffic and other dogs." · caption "Eyes on traffic and dogs"
- Photo: `traffic-eye.jpg` · Char: phuong · `point` · neutral
- In: keyword slide +40 · note fade +140 · char rise +90 · photo pop +40 · caption fade +180
- Push: 1.00→1.04, pan x −8→+8
- Sub: "keep a sharp eye on traffic and other dogs," 57300–61700
### S4 · 61700–64350 (2650) · phuong #C2255C
- Text: keyword "Dog body language" · note "Read what dogs tell you." · caption "Listening to dogs"
- Photo: `dog-body.jpg` · Char: phuong · `observe` · thinking
- In: keyword slide +40 · note fade +140 · char rise +90 · photo pop +40 · caption fade +180
- Push: 1.00→1.04, pan x +8→−8
- Sub: "understand basic dog body language," 61850–64350
### S5 · 64350–69000 (4650) · phuong #C2255C
- Text: keyword "Time management" · note "School first, walks right after." · caption "Balancing school and walks"
- Photo: `time-manage.jpg` · Char: phuong · `holdClock` · happy
- In: keyword slide +40 · note fade +140 · char rise +90 · photo pop +40 · caption fade +180
- Push: 1.00→1.04, pan x −8→+8
- Sub: "and manage my time well between school and walks." 64500–68400 (hold; curtain-close 68620–69000; NEXT SCENE "This job gives me extra pocket money,")

## Scene 04 · Benefits · 69000–87000 · anh `#0F8B8D` · 5 shots
Persistent chip "HUỲNH TRẦN THÙY ANH · SPEAKER 4" + persistent `.scene-head` kicker "04 · BENEFITS" + display "Why I love it." (head rise +320 at 69000). Curtain-close 68620–69000 · open 69000–69300. Expressions alternate happy/neutral.
### B1 · 69000–72900 (3900) · anh #0F8B8D
- Text: keyword "Pocket money" (~92px) · note "A little extra every week." · caption "Extra pocket money"
- Photo: `pocket-money.jpg` · Char: anh · `coin` · happy
- In: keyword slide +320 · note fade +440 · char rise +380 · photo pop +420 · caption fade +560
- Push: 1.00→1.04, pan x −8→+8
- Sub: "This job gives me extra pocket money," 69000–72900
### B2 · 72900–77350 (4450) · anh #0F8B8D
- Text: keyword "Flexible hours" · note "Hours that fit around my classes." · caption "Around my class schedule"
- Photo: `flex-hours.jpg` · Char: anh · `holdClock` · neutral
- In: keyword slide +40 · note fade +140 · char rise +90 · photo pop +40 · caption fade +180
- Push: 1.00→1.04, pan x +8→−8
- Sub: "flexible hours that never clash with my classes," 73050–77350
### B3 · 77350–79900 (2550) · anh #0F8B8D
- Text: keyword "Outdoor exercise" · note "Fresh air every single day." · caption "Daily fresh air and exercise"
- Photo: `outdoor.jpg` · Char: anh · `stretch` · happy
- In: keyword slide +40 · note fade +140 · char rise +90 · photo pop +40 · caption fade +180
- Push: 1.00→1.04, pan x −8→+8
- Sub: "daily outdoor exercise," 77500–79900
### B4 · 79900–82850 (2950) · anh #0F8B8D
- Text: keyword "Stress relief" · note "Goodbye, exam-week stress." · caption "Stress relief after studying"
- Photo: `stress-relief.jpg` · Char: anh · `thumbsUp` · neutral
- In: keyword slide +40 · note fade +140 · char rise +90 · photo pop +40 · caption fade +180
- Push: 1.00→1.04, pan x +8→−8
- Sub: "great stress relief after studying," 80050–82850
### B5 · 82850–87000 (4150) · anh #0F8B8D
- Text: keyword "Warm neighbors" · note "Friendly faces on every walk." · caption "Friendly neighbors nearby"
- Photo: `neighbors.jpg` · Char: anh · `wave` · happy
- In: keyword slide +40 · note fade +140 · char rise +90 · photo pop +40 · caption fade +180
- Push: 1.00→1.04, pan x −8→+8
- Sub: "and warm relationships with friendly neighbors." 83000–86600 (hold; curtain-close 86620–87000)

## Scene 05 · Outro · 87000–90000 · all four
### O0 · 87000–90000 · accents per host
- Text: kicker "THANK YOU" · display "Thanks for listening!" · `.outro-line` "Student Part-Time Jobs · Any questions?" · 4 `.outro-host`: Nguyễn Minh Trí · Nguyễn Phúc Khang · Trịnh Trúc Phương · Huỳnh Trần Thùy Anh
- Char: tri `stand`/happy · khang `walk`/happy · phuong `hug`/happy · anh `wave`/happy
- In: curtain-open 87000–87300 · kicker rise +320 · display rise +400 · hosts pop +520 / +620 / +720 / +820 (stagger 100) · names fade +80 after each · outro-line rise +1100
- Push: 87300–89500 content 1.00→1.03 · curtain-close 89550–90000 (final black/orange/yellow wipe to end)
- Sub: active "Thanks for listening!" (87000–90000) · side label "END" · `#sub-next` "See you next time!"

## Subtitle beats (exact script split at natural pauses)
Pace: tri ~1.6 wps · khang ~2.0 wps · phuong ~2.0 wps · anh ~1.7 wps. Phrase durations = words / pace + ~150ms comma gap. Concatenating each scene's phrases reproduces the SPEC sentence verbatim.
| Shot | Phrase (exact) | Words | Scene fraction | ms | wps |
|---|---|---|---|---|---|
| J1 | I work part-time as a dog walker | 7 | 0.000–0.232 | 6500–10900 | 1.59 |
| J1 | in my neighborhood, | 3 | 0.258–0.368 | 11400–13500 | 1.43 |
| J2 | taking dogs out for walks | 5 | 0.511–0.674 | 16200–19300 | 1.61 |
| J2 | while their owners are busy | 5 | 0.685–0.848 | 19520–22620 | 1.61 |
| J2 | at work or away. | 4 | 0.855–0.981 | 22740–25140 | 1.67 |
| D1 | My daily duties include picking up and dropping off the dogs on time, | 13 | 0.000–0.288 | 25500–32400 | 1.88 |
| D2 | keeping them safely on a leash, | 6 | 0.294–0.423 | 32550–35650 | 1.94 |
| D3 | giving them enough exercise and bathroom breaks, | 7 | 0.429–0.571 | 35800–39200 | 2.06 |
| D4 | cleaning up after them, | 4 | 0.577–0.669 | 39350–41550 | 1.82 |
| D5 | and texting the owners | 4 | 0.675–0.763 | 41700–43800 | 1.90 |
| D5 | if I notice anything unusual about their health or behavior. | 10 | 0.766–0.971 | 43880–48800 | 2.03 |
| S1 | To do this job well, I need to love animals, | 10 | 0.000–0.262 | 49500–54600 | 1.96 |
| S2 | stay patient and reliable, | 4 | 0.269–0.392 | 54750–57150 | 1.67 |
| S3 | keep a sharp eye on traffic and other dogs, | 9 | 0.400–0.626 | 57300–61700 | 2.05 |
| S4 | understand basic dog body language, | 5 | 0.633–0.762 | 61850–64350 | 2.00 |
| S5 | and manage my time well between school and walks. | 9 | 0.769–0.969 | 64500–68400 | 2.31 |
| B1 | This job gives me extra pocket money, | 7 | 0.000–0.217 | 69000–72900 | 1.79 |
| B2 | flexible hours that never clash with my classes, | 8 | 0.225–0.464 | 73050–77350 | 1.86 |
| B3 | daily outdoor exercise, | 3 | 0.472–0.606 | 77500–79900 | 1.25 |
| B4 | great stress relief after studying, | 5 | 0.614–0.769 | 80050–82850 | 1.79 |
| B5 | and warm relationships with friendly neighbors. | 6 | 0.778–0.978 | 83000–86600 | 1.67 |
