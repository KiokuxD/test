(function (global) {
  'use strict';

  var BPM = 84;
  var EIGHTH_SEC = 60 / BPM / 2; // ~0.3571s
  var LOOKAHEAD_MS = 60;
  var SCHEDULE_AHEAD_SEC = 0.22;

  // Warm, unobtrusive 4-bar progression (Fmaj7 -> Em7 -> Am7 -> Cmaj7)
  // Frequencies in Hz
  var PROGRESSION = [
    {
      pad: [174.61, 261.63, 329.63], // F3, C4, E4
      arp: [174.61, 261.63, 329.63, 440.0, 329.63, 261.63, 392.0, 329.63]
    },
    {
      pad: [164.81, 246.94, 293.66], // E3, B3, D4
      arp: [164.81, 246.94, 293.66, 392.0, 293.66, 246.94, 329.63, 293.66]
    },
    {
      pad: [220.0, 261.63, 329.63], // A3, C4, E4
      arp: [220.0, 329.63, 392.0, 493.88, 392.0, 329.63, 440.0, 329.63]
    },
    {
      pad: [130.81, 246.94, 329.63], // C3, B3, E4
      arp: [130.81, 261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 261.63]
    }
  ];

  var state = {
    initialized: false,
    disabled: false,
    ctx: null,
    masterGain: null,
    musicPlayGain: null,
    musicDuckGain: null,
    musicFilter: null,
    sfxGain: null,
    noiseBuffer: null,
    muted: false,
    musicEnabled: true,
    playing: true,
    ducked: false,
    schedulerId: null,
    nextNoteTime: 0,
    stepIndex: 0,
    gestureBound: false
  };

  function isRenderMode() {
    try {
      if (typeof window === 'undefined' || !window.location) return false;
      var params = new URLSearchParams(window.location.search);
      return params.get('render') === '1';
    } catch (e) {
      return false;
    }
  }

  function ensureContext() {
    if (state.disabled) return null;
    if (state.ctx) return state.ctx;

    var AudioCtx =
      (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext)) ||
      null;
    if (!AudioCtx) return null;

    var ctx = new AudioCtx();
    state.ctx = ctx;

    // Master gain
    var master = ctx.createGain();
    master.gain.setValueAtTime(state.muted ? 0 : 1, ctx.currentTime);
    master.connect(ctx.destination);
    state.masterGain = master;

    // Music chain: source -> musicFilter (warm LP) -> musicDuckGain -> musicPlayGain -> master
    var musicPlayGain = ctx.createGain();
    musicPlayGain.gain.setValueAtTime(state.playing && state.musicEnabled ? 0.16 : 0, ctx.currentTime);
    musicPlayGain.connect(master);
    state.musicPlayGain = musicPlayGain;

    var musicDuckGain = ctx.createGain();
    musicDuckGain.gain.setValueAtTime(state.ducked ? 0.2 : 1.0, ctx.currentTime);
    musicDuckGain.connect(musicPlayGain);
    state.musicDuckGain = musicDuckGain;

    var musicFilter = ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.setValueAtTime(1350, ctx.currentTime);
    musicFilter.Q.setValueAtTime(0.6, ctx.currentTime);
    musicFilter.connect(musicDuckGain);
    state.musicFilter = musicFilter;

    // SFX chain -> master
    var sfxGain = ctx.createGain();
    sfxGain.gain.setValueAtTime(0.75, ctx.currentTime);
    sfxGain.connect(master);
    state.sfxGain = sfxGain;

    // Pre-build 1s soft white noise buffer for filtered curtain whooshes
    var sampleRate = ctx.sampleRate || 44100;
    var length = Math.floor(sampleRate * 1.0);
    var buffer = ctx.createBuffer(1, length, sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    state.noiseBuffer = buffer;

    return ctx;
  }

  function bindFirstGesture() {
    if (state.gestureBound || typeof window === 'undefined') return;
    state.gestureBound = true;

    var onGesture = function () {
      window.removeEventListener('pointerdown', onGesture, true);
      window.removeEventListener('keydown', onGesture, true);
      window.removeEventListener('touchstart', onGesture, true);
      unlock();
    };

    window.addEventListener('pointerdown', onGesture, true);
    window.addEventListener('keydown', onGesture, true);
    window.addEventListener('touchstart', onGesture, true);
  }

  function scheduleRhodesNote(ctx, freq, time) {
    // Soft Rhodes / marimba blend: fundamental sine + gentle triangle overtone
    var osc1 = ctx.createOscillator();
    var osc2 = ctx.createOscillator();
    var noteGain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, time);

    var overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.14, time);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

    osc1.connect(noteGain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(noteGain);

    noteGain.gain.setValueAtTime(0.0001, time);
    noteGain.gain.linearRampToValueAtTime(0.24, time + 0.015);
    noteGain.gain.exponentialRampToValueAtTime(0.0008, time + 0.65);

    noteGain.connect(state.musicFilter);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + 0.7);
    osc2.stop(time + 0.7);
  }

  function schedulePadChord(ctx, freqs, time) {
    var duration = EIGHTH_SEC * 8; // 1 bar
    for (var i = 0; i < freqs.length; i++) {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqs[i], time);

      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(0.075, time + 0.45);
      g.gain.setValueAtTime(0.075, time + duration - 0.55);
      g.gain.exponentialRampToValueAtTime(0.0008, time + duration);

      osc.connect(g);
      g.connect(state.musicFilter);

      osc.start(time);
      osc.stop(time + duration + 0.05);
    }
  }

  function runScheduler() {
    var ctx = state.ctx;
    if (!ctx || !state.playing || !state.musicEnabled || state.disabled) return;
    if (ctx.state !== 'running') return;

    // Prevent scheduling backlog if tab was backgrounded
    if (state.nextNoteTime < ctx.currentTime - 0.25) {
      state.nextNoteTime = ctx.currentTime + 0.05;
    }

    while (state.nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      var barIndex = Math.floor(state.stepIndex / 8) % PROGRESSION.length;
      var stepInBar = state.stepIndex % 8;
      var bar = PROGRESSION[barIndex];

      if (stepInBar === 0) {
        schedulePadChord(ctx, bar.pad, state.nextNoteTime);
      }

      // Skip one eighth-note occasionally for breathing room
      if (stepInBar !== 5) {
        scheduleRhodesNote(ctx, bar.arp[stepInBar], state.nextNoteTime);
      }

      state.nextNoteTime += EIGHTH_SEC;
      state.stepIndex = (state.stepIndex + 1) % (PROGRESSION.length * 8);
    }
  }

  function startMusicLoop() {
    var ctx = state.ctx;
    if (!ctx || state.disabled || !state.musicEnabled || !state.playing) return;

    var now = ctx.currentTime;
    state.musicPlayGain.gain.cancelScheduledValues(now);
    state.musicPlayGain.gain.setTargetAtTime(0.16, now, 0.12);

    if (!state.schedulerId) {
      state.nextNoteTime = now + 0.06;
      state.schedulerId = global.setInterval(runScheduler, LOOKAHEAD_MS);
      runScheduler();
    }
  }

  function stopMusicLoop() {
    if (state.schedulerId) {
      global.clearInterval(state.schedulerId);
      state.schedulerId = null;
    }
    if (state.ctx && state.musicPlayGain) {
      var now = state.ctx.currentTime;
      state.musicPlayGain.gain.cancelScheduledValues(now);
      state.musicPlayGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  function init(opts) {
    if (isRenderMode()) {
      state.disabled = true;
      state.initialized = true;
      return;
    }
    if (opts && typeof opts === 'object') {
      if (typeof opts.muted === 'boolean') state.muted = opts.muted;
      if (typeof opts.musicEnabled === 'boolean') state.musicEnabled = opts.musicEnabled;
      if (typeof opts.playing === 'boolean') state.playing = opts.playing;
    }
    state.initialized = true;
    bindFirstGesture();
  }

  function unlock() {
    if (state.disabled) return Promise.resolve(false);
    var ctx = ensureContext();
    if (!ctx) return Promise.resolve(false);

    var resumePromise = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
    return resumePromise
      .then(function () {
        if (!state.muted && state.musicEnabled && state.playing) {
          startMusicLoop();
        }
        return true;
      })
      .catch(function () {
        return false;
      });
  }

  function setPlaying(bool) {
    state.playing = Boolean(bool);
    if (state.disabled || !state.ctx) return;

    if (state.playing && state.musicEnabled && !state.muted) {
      if (state.ctx.state === 'suspended') {
        state.ctx.resume().then(startMusicLoop).catch(function () {});
      } else {
        startMusicLoop();
      }
    } else if (!state.playing) {
      stopMusicLoop();
    }
  }

  function setMuted(bool) {
    state.muted = Boolean(bool);
    if (state.disabled || !state.ctx || !state.masterGain) return;

    var now = state.ctx.currentTime;
    state.masterGain.gain.cancelScheduledValues(now);
    state.masterGain.gain.setTargetAtTime(state.muted ? 0 : 1, now, 0.03);

    if (!state.muted && state.musicEnabled && state.playing) {
      startMusicLoop();
    }
  }

  function isMuted() {
    return state.muted;
  }

  function setDuck(bool) {
    state.ducked = Boolean(bool);
    if (state.disabled || !state.ctx || !state.musicDuckGain) return;

    var now = state.ctx.currentTime;
    state.musicDuckGain.gain.cancelScheduledValues(now);
    state.musicDuckGain.gain.setTargetAtTime(state.ducked ? 0.2 : 1.0, now, 0.08);
  }

  function canPlaySfx() {
    return !state.disabled && !state.muted && state.ctx && state.ctx.state === 'running';
  }

  function playWarmChord(ctx, freqs, startTime, duration) {
    for (var i = 0; i < freqs.length; i++) {
      var t = startTime + i * 0.035;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();

      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freqs[i], t);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.065, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.0008, t + duration);

      osc.connect(g);
      g.connect(state.sfxGain);

      osc.start(t);
      osc.stop(t + duration + 0.05);
    }
  }

  function onSceneChange(sceneId) {
    if (!canPlaySfx()) return;
    var ctx = state.ctx;
    var now = ctx.currentTime;

    // Soft filtered-noise curtain whoosh
    if (state.noiseBuffer) {
      var src = ctx.createBufferSource();
      src.buffer = state.noiseBuffer;

      var filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.4, now);
      filter.frequency.setValueAtTime(320, now);
      filter.frequency.exponentialRampToValueAtTime(920, now + 0.18);
      filter.frequency.exponentialRampToValueAtTime(380, now + 0.42);

      var whooshGain = ctx.createGain();
      whooshGain.gain.setValueAtTime(0.0001, now);
      whooshGain.gain.linearRampToValueAtTime(0.055, now + 0.12);
      whooshGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.44);

      src.connect(filter);
      filter.connect(whooshGain);
      whooshGain.connect(state.sfxGain);

      src.start(now);
      src.stop(now + 0.46);
    }

    if (sceneId === 'outro') {
      // Gentle warm Cmaj9 outro chord
      playWarmChord(ctx, [261.63, 329.63, 392.0, 493.88, 587.33], now + 0.04, 1.45);
    } else {
      // Soft chime pair
      playWarmChord(ctx, [392.0, 587.33], now + 0.03, 0.55);
    }
  }

  function onShotCut() {
    if (!canPlaySfx()) return;
    var ctx = state.ctx;
    var now = ctx.currentTime;

    var osc = ctx.createOscillator();
    var g = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.026);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.04, now + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);

    osc.connect(g);
    g.connect(state.sfxGain);

    osc.start(now);
    osc.stop(now + 0.04);
  }

  function onDutyChange() {
    if (!canPlaySfx()) return;
    var ctx = state.ctx;
    var now = ctx.currentTime;

    var osc = ctx.createOscillator();
    var g = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.035);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.05, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);

    osc.connect(g);
    g.connect(state.sfxGain);

    osc.start(now);
    osc.stop(now + 0.05);
  }

  function playCountdownBeep(isGo) {
    if (!canPlaySfx()) return;
    var ctx = state.ctx;
    var now = ctx.currentTime;

    var freq = isGo ? 660 : 440;
    var duration = isGo ? 0.22 : 0.13;

    var osc = ctx.createOscillator();
    var g = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(isGo ? 0.14 : 0.1, now + 0.008);
    g.gain.setValueAtTime(isGo ? 0.14 : 0.1, now + duration - 0.03);
    g.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(g);
    g.connect(state.sfxGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  global.EXPLAINER_AUDIO = {
    init: init,
    unlock: unlock,
    setPlaying: setPlaying,
    setMuted: setMuted,
    isMuted: isMuted,
    setDuck: setDuck,
    onSceneChange: onSceneChange,
    onShotCut: onShotCut,
    onDutyChange: onDutyChange,
    playCountdownBeep: playCountdownBeep
  };
})(typeof window !== 'undefined' ? window : this);
