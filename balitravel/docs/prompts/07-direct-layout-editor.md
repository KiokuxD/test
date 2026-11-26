# Direct typography editor

User requests Canva-like pointer selection, drag and corner resizing, not CSS values alone.

- Opt in with `?edit=1`; normal page retains current scroll and has no editor UI/listeners/timers/storage work.
- Targets: two intro script blocks, intro place label and lede, detail script and lede.
- Selection frame accounts for calligraphy ink extending beyond its em box.
- Drag moves; corner resize scales uniformly; keyboard nudges; Undo/Redo and Reset.
- Separate responsive draft buckets, explicit local Save, JSON Export for applying later to source. Draft does not silently alter normal page.
- Intro/detail scene switch; pause existing scene animation only in editor, exit via reload without editor parameter.
- Existing typography/map/animation functions are reused and not rewritten.

Ownership: Sol implements `src/layout-editor.js` and tests; main adds HTML hook, reviews, verifies and writes handoff. Scope <=400 lines per implementation round.
