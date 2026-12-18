/* ============================================================
   Voice Studio — cue-by-cue & full-take voiceover recorder
   Exports window.VOICE_STUDIO = { init(playerApi), open(), close(), isOpen() }
   ============================================================ */
(() => {
  'use strict';

  const SPEAKER_META = [
    { id: 'tri',    num: 1, slug: 'tri',    tab: '1 · Nguyễn Minh Trí (Dog Walker)',            short: 'Nguyễn Minh Trí',     job: 'Dog Walker',         accent: '#2563EB' },
    { id: 'khang',  num: 2, slug: 'khang',  tab: '2 · Nguyễn Phúc Khang (Teaching Assistant)',  short: 'Nguyễn Phúc Khang',   job: 'Teaching Assistant', accent: '#F0642D' },
    { id: 'phuong', num: 3, slug: 'phuong', tab: '3 · Trịnh Trúc Phương (Product Consultant)',  short: 'Trịnh Trúc Phương',   job: 'Product Consultant', accent: '#C2255C' },
    { id: 'anh',    num: 4, slug: 'anh',    tab: '4 · Huỳnh Trần Thùy Anh (Waitress)',          short: 'Huỳnh Trần Thùy Anh', job: 'Waitress',           accent: '#0F8B8D' }
  ];

  const COUNTDOWN_STEPS = [3, 2, 1];
  const COUNTDOWN_STEP_MS = 900;

  let api = null;
  let root = null;
  let styleInjected = false;
  let openState = false;

  let activeSpeakerId = 'tri';
  let activeMode = 'cue'; // 'cue' | 'full'

  // Recorded audio storage:
  // cueRecordings[speakerId][cueIndex] = { buffer: AudioBuffer, wavBlob: Blob, url: string, durationMs: number }
  // fullRecordings[speakerId] = { buffer: AudioBuffer, wavBlob: Blob, url: string, durationMs: number }
  const cueRecordings = { tri: {}, khang: {}, phuong: {}, anh: {} };
  const fullRecordings = { tri: null, khang: null, phuong: null, anh: null };

  // Media / Audio state
  let micStream = null;
  let audioCtx = null;
  let activeRecorder = null;
  let activePlayback = null; // { audio: HTMLAudioElement, key: string }

  // Active job state (preview, countdown, recording)
  let currentJob = null; // { kind: 'preview'|'countdown'|'record', key: string, cancel: fn }

  /* ---------- Utilities ---------- */
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtSec(ms) {
    return (Math.max(0, ms) / 1000).toFixed(1) + 's';
  }

  function getAudioContext() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) throw new Error('Web Audio API is not supported in this browser.');
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function getSceneForSpeaker(speakerId) {
    if (!api || !Array.isArray(api.SCENES)) return null;
    return api.SCENES.find(sc => sc && sc.id === speakerId) || null;
  }

  function getCuesForSpeaker(speakerId) {
    const sc = getSceneForSpeaker(speakerId);
    if (!sc || !Array.isArray(sc.parts) || sc.parts.length === 0) return [];
    const sceneDur = Math.max(1, sc.end - sc.start);
    return sc.parts.map((part, idx) => {
      const startMs = Math.round(sc.start + part.at * sceneDur);
      const nextAt = idx + 1 < sc.parts.length ? sc.parts[idx + 1].at : 1;
      const endMs = idx + 1 < sc.parts.length
        ? Math.round(sc.start + nextAt * sceneDur)
        : sc.end;
      const durMs = Math.max(200, endMs - startMs);
      return {
        index: idx,
        num: idx + 1,
        total: sc.parts.length,
        text: part.text,
        startMs,
        endMs,
        durMs
      };
    });
  }

  /* ---------- 16-bit PCM WAV Encoder ---------- */
  function mixToMono(audioBuffer) {
    const len = audioBuffer.length;
    const chCount = audioBuffer.numberOfChannels;
    if (chCount === 1) {
      return new Float32Array(audioBuffer.getChannelData(0));
    }
    const out = new Float32Array(len);
    for (let c = 0; c < chCount; c++) {
      const data = audioBuffer.getChannelData(c);
      for (let i = 0; i < len; i++) {
        out[i] += data[i] / chCount;
      }
    }
    return out;
  }

  function resampleLinear(samples, fromRate, toRate) {
    if (fromRate === toRate) return samples;
    const ratio = fromRate / toRate;
    const newLen = Math.max(1, Math.round(samples.length / ratio));
    const out = new Float32Array(newLen);
    for (let i = 0; i < newLen; i++) {
      const pos = i * ratio;
      const i0 = Math.floor(pos);
      const i1 = Math.min(samples.length - 1, i0 + 1);
      const frac = pos - i0;
      out[i] = samples[i0] * (1 - frac) + samples[i1] * frac;
    }
    return out;
  }

  function encodeWav16(samples, sampleRate) {
    const numSamples = samples.length;
    const dataBytes = numSamples * 2;
    const buf = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buf);

    function writeAscii(offset, str) {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    }

    writeAscii(0, 'RIFF');
    view.setUint32(4, 36 + dataBytes, true);
    writeAscii(8, 'WAVE');
    writeAscii(12, 'fmt ');
    view.setUint32(16, 16, true);           // PCM chunk size
    view.setUint16(20, 1, true);            // PCM format
    view.setUint16(22, 1, true);            // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true); // Byte rate
    view.setUint16(32, 2, true);            // Block align
    view.setUint16(34, 16, true);           // Bits per sample
    writeAscii(36, 'data');
    view.setUint32(40, dataBytes, true);

    let offset = 44;
    for (let i = 0; i < numSamples; i++) {
      let s = samples[i];
      if (s > 1) s = 1;
      else if (s < -1) s = -1;
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      offset += 2;
    }

    return new Blob([buf], { type: 'audio/wav' });
  }

  function audioBufferToWavBlob(audioBuffer) {
    const mono = mixToMono(audioBuffer);
    return encodeWav16(mono, audioBuffer.sampleRate);
  }

  function stitchSpeakerCuesToWav(speakerId) {
    const sc = getSceneForSpeaker(speakerId);
    const cues = getCuesForSpeaker(speakerId);
    const recs = cueRecordings[speakerId] || {};
    const recordedEntries = cues
      .map(c => ({ cue: c, rec: recs[c.index] }))
      .filter(item => item.rec && item.rec.buffer);

    if (!sc || recordedEntries.length === 0) return null;

    const targetRate = recordedEntries[0].rec.buffer.sampleRate || 48000;
    const sceneDurSamples = Math.round(((sc.end - sc.start) / 1000) * targetRate);

    let totalSamples = sceneDurSamples;
    const prepared = recordedEntries.map(({ cue, rec }) => {
      const mono = mixToMono(rec.buffer);
      const resampled = resampleLinear(mono, rec.buffer.sampleRate, targetRate);
      const offsetSamples = Math.max(0, Math.round(((cue.startMs - sc.start) / 1000) * targetRate));
      totalSamples = Math.max(totalSamples, offsetSamples + resampled.length);
      return { offsetSamples, samples: resampled };
    });

    const out = new Float32Array(totalSamples);
    for (const { offsetSamples, samples } of prepared) {
      const fadeLen = Math.min(Math.floor(targetRate * 0.01), Math.floor(samples.length / 4));
      for (let i = 0; i < samples.length; i++) {
        let gain = 1;
        if (fadeLen > 0) {
          if (i < fadeLen) gain = i / fadeLen;
          else if (i >= samples.length - fadeLen) gain = (samples.length - 1 - i) / fadeLen;
        }
        const idx = offsetSamples + i;
        out[idx] = Math.max(-1, Math.min(1, out[idx] + samples[i] * gain));
      }
    }

    return encodeWav16(out, targetRate);
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  /* ---------- Mic & Recording Helpers ---------- */
  async function ensureMicStream() {
    if (micStream && micStream.active) {
      const live = micStream.getAudioTracks().some(t => t.readyState === 'live');
      if (live) return micStream;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Microphone recording is not supported in this browser.');
    }
    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });
    return micStream;
  }

  function pickMimeType() {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus'
    ];
    for (const mime of candidates) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    }
    return '';
  }

  function setBgmDuck(ducked) {
    try {
      window.EXPLAINER_AUDIO?.setDuck?.(!!ducked);
    } catch (_) {}
  }

  function playCountdownBeep(step) {
    try {
      window.EXPLAINER_AUDIO?.playCountdownBeep?.(step);
    } catch (_) {}
  }

  /* ---------- Active Job / Playback Cancellation ---------- */
  function stopPlayback() {
    if (!activePlayback) return;
    const prevKey = activePlayback.key;
    try {
      activePlayback.audio.pause();
      activePlayback.audio.currentTime = 0;
    } catch (_) {}
    activePlayback = null;
    updatePlayButtonUI(prevKey, false);
  }

  function cancelCurrentJob() {
    if (!currentJob) return;
    const job = currentJob;
    currentJob = null;
    try {
      job.cancel();
    } catch (_) {}
  }

  /* ---------- Preview Shot ---------- */
  function startPreview(key, startMs, durMs) {
    stopPlayback();
    if (currentJob && currentJob.kind === 'preview' && currentJob.key === key) {
      cancelCurrentJob();
      return;
    }
    cancelCurrentJob();
    if (!api) return;

    let rafId = 0;
    let cancelled = false;
    const t0 = performance.now();

    api.pause();
    api.seek(startMs);
    api.play();

    setCardStatus(key, 'preview', `Previewing ${fmtSec(durMs)}…`);
    updatePreviewButtonUI(key, true);

    function tick() {
      if (cancelled) return;
      const elapsed = performance.now() - t0;
      if (elapsed >= durMs) {
        cleanup(true);
        return;
      }
      updateProgressUI(key, elapsed, durMs);
      rafId = requestAnimationFrame(tick);
    }

    function cleanup(pauseStage) {
      if (cancelled) return;
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (pauseStage) api.pause();
      if (currentJob && currentJob.key === key) currentJob = null;
      updatePreviewButtonUI(key, false);
      updateProgressUI(key, 0, durMs, true);
      setCardStatus(key, '', '');
    }

    currentJob = {
      kind: 'preview',
      key,
      cancel: () => cleanup(true)
    };
    rafId = requestAnimationFrame(tick);
  }

  /* ---------- Record Cue or Full Take ---------- */
  async function startRecordFlow(key, speakerId, cueIndexOrNull, startMs, durMs) {
    stopPlayback();
    cancelCurrentJob();
    if (!api) return;

    let cancelled = false;
    let countdownTimer = 0;
    let rafId = 0;
    let stopTimeout = 0;

    setCardStatus(key, 'countdown', 'Requesting microphone…');
    setRecordButtonState(key, 'countdown');

    currentJob = {
      kind: 'countdown',
      key,
      cancel: () => {
        cancelled = true;
        clearTimeout(countdownTimer);
        clearTimeout(stopTimeout);
        cancelAnimationFrame(rafId);
        setBgmDuck(false);
        try { api.pause(); } catch (_) {}
        if (activeRecorder && activeRecorder.state === 'recording') {
          try { activeRecorder.stop(); } catch (_) {}
        }
        setRecordButtonState(key, 'idle');
        setCountdownOverlay(key, null);
        updateProgressUI(key, 0, durMs, true);
        setCardStatus(key, '', '');
      }
    };

    let stream;
    try {
      getAudioContext();
      stream = await ensureMicStream();
    } catch (err) {
      if (currentJob && currentJob.key === key) currentJob = null;
      setRecordButtonState(key, 'idle');
      setCardStatus(key, 'error', err && err.message ? err.message : 'Microphone access denied.');
      return;
    }

    if (cancelled) return;

    // 3 - 2 - 1 Countdown
    for (const step of COUNTDOWN_STEPS) {
      if (cancelled) return;
      setCountdownOverlay(key, step);
      setCardStatus(key, 'countdown', `Get ready… ${step}`);
      playCountdownBeep(step);
      await new Promise(resolve => {
        countdownTimer = setTimeout(resolve, COUNTDOWN_STEP_MS);
      });
    }

    if (cancelled) return;
    setCountdownOverlay(key, null);

    // Start actual recording
    const mimeType = pickMimeType();
    const chunks = [];
    let recorder;
    try {
      recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
    } catch (_) {
      recorder = new MediaRecorder(stream);
    }
    activeRecorder = recorder;

    let manualOrAutoStopped = false;
    const t0 = performance.now();

    recorder.ondataavailable = e => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = async () => {
      cancelAnimationFrame(rafId);
      clearTimeout(stopTimeout);
      setBgmDuck(false);
      try { api.pause(); } catch (_) {}
      activeRecorder = null;

      if (cancelled && !manualOrAutoStopped) return;

      if (currentJob && currentJob.key === key) currentJob = null;
      setRecordButtonState(key, 'processing');
      setCardStatus(key, 'processing', 'Encoding WAV…');

      try {
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const arrBuf = await blob.arrayBuffer();
        const ctx = getAudioContext();
        const decoded = await ctx.decodeAudioData(arrBuf.slice(0));
        const wavBlob = audioBufferToWavBlob(decoded);
        const url = URL.createObjectURL(wavBlob);
        const entry = {
          buffer: decoded,
          wavBlob,
          url,
          durationMs: Math.round(decoded.duration * 1000)
        };

        if (cueIndexOrNull === null) {
          if (fullRecordings[speakerId]?.url) URL.revokeObjectURL(fullRecordings[speakerId].url);
          fullRecordings[speakerId] = entry;
        } else {
          if (cueRecordings[speakerId][cueIndexOrNull]?.url) {
            URL.revokeObjectURL(cueRecordings[speakerId][cueIndexOrNull].url);
          }
          cueRecordings[speakerId][cueIndexOrNull] = entry;
        }

        renderBody();
      } catch (err) {
        setRecordButtonState(key, 'idle');
        updateProgressUI(key, 0, durMs, true);
        setCardStatus(key, 'error', 'Could not decode recorded audio.');
      }
    };

    currentJob = {
      kind: 'record',
      key,
      cancel: () => {
        cancelled = true;
        clearTimeout(stopTimeout);
        cancelAnimationFrame(rafId);
        setBgmDuck(false);
        try { api.pause(); } catch (_) {}
        if (recorder && recorder.state === 'recording') {
          try { recorder.stop(); } catch (_) {}
        }
        setRecordButtonState(key, 'idle');
        updateProgressUI(key, 0, durMs, true);
        setCardStatus(key, '', '');
      },
      stopAndSave: () => {
        if (manualOrAutoStopped) return;
        manualOrAutoStopped = true;
        clearTimeout(stopTimeout);
        cancelAnimationFrame(rafId);
        if (recorder && recorder.state === 'recording') {
          recorder.stop();
        }
      }
    };

    setBgmDuck(true);
    api.pause();
    api.seek(startMs);
    api.play();

    recorder.start(100);
    setRecordButtonState(key, 'recording');
    setCardStatus(key, 'recording', 'Recording live…');

    function tick() {
      if (cancelled || manualOrAutoStopped) return;
      const elapsed = performance.now() - t0;
      updateProgressUI(key, Math.min(elapsed, durMs), durMs);
      if (elapsed >= durMs) {
        if (currentJob && currentJob.stopAndSave) currentJob.stopAndSave();
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    stopTimeout = setTimeout(() => {
      if (!cancelled && !manualOrAutoStopped && currentJob && currentJob.stopAndSave) {
        currentJob.stopAndSave();
      }
    }, durMs + 60);

    rafId = requestAnimationFrame(tick);
  }

  function stopActiveRecording() {
    if (currentJob && currentJob.kind === 'record' && currentJob.stopAndSave) {
      currentJob.stopAndSave();
    } else {
      cancelCurrentJob();
    }
  }

  function togglePlayRecording(key, entry) {
    if (!entry || !entry.url) return;
    if (activePlayback && activePlayback.key === key) {
      stopPlayback();
      return;
    }
    stopPlayback();
    cancelCurrentJob();

    const audio = new Audio(entry.url);
    activePlayback = { audio, key };
    updatePlayButtonUI(key, true);

    audio.addEventListener('ended', () => {
      if (activePlayback && activePlayback.key === key) {
        activePlayback = null;
        updatePlayButtonUI(key, false);
      }
    });
    audio.addEventListener('error', () => {
      if (activePlayback && activePlayback.key === key) {
        activePlayback = null;
        updatePlayButtonUI(key, false);
      }
    });

    audio.play().catch(() => {
      if (activePlayback && activePlayback.key === key) {
        activePlayback = null;
        updatePlayButtonUI(key, false);
      }
    });
  }

  /* ---------- DOM Targeted Updaters ---------- */
  function findCard(key) {
    return root ? root.querySelector(`[data-card-key="${key}"]`) : null;
  }

  function setCardStatus(key, state, text) {
    const card = findCard(key);
    if (!card) return;
    const el = card.querySelector('.vs-status');
    if (!el) return;
    el.dataset.state = state || '';
    el.textContent = text || '';
  }

  function setCountdownOverlay(key, step) {
    const card = findCard(key);
    if (!card) return;
    const el = card.querySelector('.vs-countdown');
    if (!el) return;
    if (step === null || step === undefined) {
      el.hidden = true;
      el.textContent = '';
    } else {
      el.hidden = false;
      el.textContent = String(step);
    }
  }

  function updateProgressUI(key, elapsedMs, durMs, reset) {
    const card = findCard(key);
    if (!card) return;
    const fill = card.querySelector('.vs-pace-fill');
    const lbl = card.querySelector('.vs-pace-lbl');
    const pct = reset ? 0 : Math.max(0, Math.min(100, (elapsedMs / Math.max(1, durMs)) * 100));
    if (fill) fill.style.width = pct.toFixed(1) + '%';
    if (lbl) lbl.textContent = `${fmtSec(reset ? 0 : elapsedMs)} / ${fmtSec(durMs)}`;

    const isActive = !reset && elapsedMs > 0;
    card.classList.toggle('is-karaoke', isActive);
    const words = card.querySelectorAll('.vs-w');
    if (words.length) {
      if (!isActive) {
        for (let i = 0; i < words.length; i++) words[i].classList.remove('is-done', 'is-now');
      } else {
        const ratio = Math.max(0, Math.min(0.9999, elapsedMs / Math.max(1, durMs)));
        let totalW = 0;
        for (let i = 0; i < words.length; i++) totalW += Math.max(2, words[i].textContent.length);
        const target = ratio * totalW;
        let acc = 0, activeIdx = 0;
        for (let i = 0; i < words.length; i++) {
          acc += Math.max(2, words[i].textContent.length);
          if (acc >= target) { activeIdx = i; break; }
        }
        for (let i = 0; i < words.length; i++) {
          words[i].classList.toggle('is-done', i < activeIdx);
          words[i].classList.toggle('is-now', i === activeIdx);
        }
        const nowEl = words[activeIdx];
        if (nowEl && card.querySelector('.vs-full-script')) {
          nowEl.scrollIntoView({ block: 'nearest' });
        }
      }
    }
  }

  function updatePreviewButtonUI(key, active) {
    const card = findCard(key);
    if (!card) return;
    const btn = card.querySelector('[data-action="preview"]');
    if (!btn) return;
    btn.classList.toggle('is-active', !!active);
    btn.textContent = active ? 'Stop Preview' : 'Preview Shot';
  }

  function updatePlayButtonUI(key, active) {
    const card = findCard(key);
    if (!card) return;
    const btn = card.querySelector('[data-action="play"]');
    if (!btn) return;
    btn.classList.toggle('is-active', !!active);
    btn.textContent = active ? 'Stop' : 'Play';
  }

  function setRecordButtonState(key, state) {
    const card = findCard(key);
    if (!card) return;
    const recBtn = card.querySelector('[data-action="record"]');
    const stopBtn = card.querySelector('[data-action="stop"]');
    if (recBtn) {
      recBtn.disabled = state === 'countdown' || state === 'processing' || state === 'recording';
      if (state === 'countdown') recBtn.textContent = 'Starting…';
      else if (state === 'recording') recBtn.textContent = 'Recording…';
      else if (state === 'processing') recBtn.textContent = 'Saving…';
      else recBtn.textContent = recBtn.dataset.rerecord === '1' ? 'Re-record' : 'Record';
    }
    if (stopBtn) {
      stopBtn.hidden = state !== 'recording';
    }
  }

  /* ---------- Styles & Shell ---------- */
  function injectStyles() {
    if (styleInjected) return;
    styleInjected = true;
    const style = document.createElement('style');
    style.id = 'voice-studio-styles';
    style.textContent = `
      #studio {
        position: fixed;
        top: 62px;
        right: 16px;
        bottom: 16px;
        width: min(540px, calc(100vw - 32px));
        z-index: 9000;
        display: none;
        flex-direction: column;
        background: #FAF8F4;
        color: #14161A;
        border: 2px solid #14161A;
        border-radius: 14px;
        box-shadow: 8px 8px 0 #14161A;
        font-family: var(--font-sans, 'Be Vietnam Pro', 'Segoe UI', system-ui, sans-serif);
        overflow: hidden;
      }
      #studio.is-open { display: flex; }

      .vs-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 12px 16px;
        background: #FFFFFF;
        border-bottom: 2px solid #14161A;
      }
      .vs-brand { display: flex; align-items: center; gap: 10px; min-width: 0; }
      .vs-badge {
        padding: 3px 8px;
        border-radius: 6px;
        background: #14161A;
        color: #FFD43B;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: .08em;
        text-transform: uppercase;
        flex: none;
      }
      .vs-title { font-size: 15px; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .vs-close {
        width: 32px; height: 32px;
        border: 1.5px solid #14161A;
        border-radius: 8px;
        background: #FAF8F4;
        color: #14161A;
        font-size: 18px;
        font-weight: 700;
        line-height: 1;
        cursor: pointer;
        flex: none;
      }
      .vs-close:hover { background: #14161A; color: #FFFFFF; }

      .vs-tabs {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 6px;
        padding: 10px 14px;
        background: #F3EFE6;
        border-bottom: 1.5px solid #E4E0D8;
      }
      .vs-tab {
        display: flex;
        align-items: center;
        gap: 7px;
        padding: 7px 10px;
        border: 1.5px solid #D5CFC2;
        border-radius: 8px;
        background: #FFFFFF;
        color: #14161A;
        font-size: 12px;
        font-weight: 700;
        text-align: left;
        cursor: pointer;
        transition: border-color .12s, box-shadow .12s;
      }
      .vs-tab:hover { border-color: #14161A; }
      .vs-tab.is-active {
        border-color: #14161A;
        box-shadow: 3px 3px 0 var(--hc, #2563EB);
      }
      .vs-tab-dot {
        width: 9px; height: 9px;
        border-radius: 50%;
        background: var(--hc, #2563EB);
        flex: none;
      }
      .vs-tab-lbl {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .vs-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 14px;
        background: #FFFFFF;
        border-bottom: 1.5px solid #E4E0D8;
      }
      .vs-mode-group {
        display: inline-flex;
        padding: 3px;
        background: #F3EFE6;
        border: 1.5px solid #D5CFC2;
        border-radius: 8px;
        gap: 3px;
      }
      .vs-mode-btn {
        padding: 5px 10px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: #5C6470;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .vs-mode-btn.is-active {
        background: #14161A;
        color: #FFFFFF;
      }

      .vs-dl-all {
        padding: 6px 11px;
        border: 1.5px solid #14161A;
        border-radius: 8px;
        background: var(--hc, #2563EB);
        color: #FFFFFF;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 2px 2px 0 #14161A;
      }
      .vs-dl-all:disabled {
        opacity: .42;
        cursor: not-allowed;
        box-shadow: none;
      }

      .vs-body {
        flex: 1;
        overflow-y: auto;
        padding: 12px 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      .vs-summary {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 12px;
        font-weight: 600;
        color: #5C6470;
        padding: 0 2px;
      }

      .vs-card {
        position: relative;
        background: #FFFFFF;
        border: 1.5px solid #14161A;
        border-radius: 10px;
        padding: 11px 12px;
        box-shadow: 3px 3px 0 #E4E0D8;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .vs-card.has-rec {
        border-color: #14161A;
        box-shadow: 3px 3px 0 var(--hc, #2563EB);
      }

      .vs-card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .vs-cue-num {
        font-size: 11.5px;
        font-weight: 800;
        letter-spacing: .06em;
        text-transform: uppercase;
        color: var(--hc, #2563EB);
      }
      .vs-cue-dur {
        padding: 2px 8px;
        border-radius: 99px;
        background: #F3EFE6;
        color: #14161A;
        font-size: 11.5px;
        font-weight: 800;
        font-variant-numeric: tabular-nums;
      }

      .vs-cue-text {
        font-size: 14.5px;
        font-weight: 600;
        line-height: 1.55;
        color: #14161A;
      }
      .vs-w {
        display: inline;
        border-radius: 4px;
        transition: background-color .08s, color .08s;
      }
      .vs-card.is-karaoke .vs-w { color: #8D94A0; }
      .vs-card.is-karaoke .vs-w.is-done { color: #14161A; font-weight: 700; }
      .vs-card.is-karaoke .vs-w.is-now {
        color: #14161A;
        font-weight: 800;
        background: #FFD43B;
        padding: 1px 4px;
        margin: 0 -2px;
        box-shadow: 0 2px 0 #14161A;
      }
      .vs-full-script {
        max-height: 220px;
        overflow-y: auto;
        padding: 8px 10px;
        background: #FAF8F4;
        border: 1px solid #E4E0D8;
        border-radius: 8px;
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: 13px;
        line-height: 1.45;
      }
      .vs-full-line strong {
        color: var(--hc, #2563EB);
        margin-right: 4px;
      }

      .vs-pace {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .vs-pace-bar {
        flex: 1;
        height: 8px;
        background: #EFECE4;
        border-radius: 99px;
        overflow: hidden;
        border: 1px solid #D5CFC2;
      }
      .vs-pace-fill {
        width: 0%;
        height: 100%;
        background: var(--hc, #2563EB);
      }
      .vs-pace-lbl {
        font-size: 11.5px;
        font-weight: 700;
        color: #5C6470;
        font-variant-numeric: tabular-nums;
        min-width: 78px;
        text-align: right;
      }

      .vs-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .vs-btn {
        padding: 6px 10px;
        border: 1.5px solid #14161A;
        border-radius: 7px;
        background: #FAF8F4;
        color: #14161A;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .vs-btn:hover:not(:disabled) { background: #EFECE4; }
      .vs-btn:disabled { opacity: .45; cursor: not-allowed; }
      .vs-btn-rec {
        background: #DC2626;
        color: #FFFFFF;
        border-color: #14161A;
      }
      .vs-btn-rec:hover:not(:disabled) { background: #B91C1C; }
      .vs-btn-stop {
        background: #14161A;
        color: #FFD43B;
      }
      .vs-btn.is-active {
        background: #14161A;
        color: #FFFFFF;
      }

      .vs-status {
        font-size: 11.5px;
        font-weight: 700;
        min-height: 15px;
        color: #5C6470;
      }
      .vs-status[data-state="recording"] { color: #DC2626; }
      .vs-status[data-state="countdown"] { color: #D97706; }
      .vs-status[data-state="error"] { color: #DC2626; }

      .vs-countdown {
        position: absolute;
        inset: 0;
        background: rgba(20, 22, 26, 0.84);
        color: #FFD43B;
        border-radius: 9px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 54px;
        font-weight: 900;
        letter-spacing: .04em;
        z-index: 3;
      }
      .vs-countdown[hidden] { display: none; }
    `;
    document.head.appendChild(style);
  }

  function ensureStudioDom() {
    injectStyles();
    let el = document.getElementById('studio');
    if (!el) {
      el = document.createElement('aside');
      el.id = 'studio';
      el.setAttribute('aria-label', 'Voice Studio Recorder');
      document.body.appendChild(el);
    }
    root = el;

    if (!root.dataset.vsBound) {
      root.dataset.vsBound = '1';
      root.innerHTML = `
        <div class="vs-head">
          <div class="vs-brand">
            <span class="vs-badge">Voice Studio</span>
            <span class="vs-title">Cue-by-Cue Dubbing Recorder</span>
          </div>
          <button class="vs-close" type="button" id="vs-close" aria-label="Close Voice Studio">&times;</button>
        </div>
        <div class="vs-tabs" id="vs-tabs"></div>
        <div class="vs-toolbar" id="vs-toolbar"></div>
        <div class="vs-body" id="vs-body"></div>
      `;

      root.querySelector('#vs-close').addEventListener('click', close);
      root.addEventListener('click', onStudioClick);

      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && openState) {
          close();
        }
      });
    }
  }

  /* ---------- Rendering ---------- */
  function renderTabs() {
    if (!root) return;
    const tabsEl = root.querySelector('#vs-tabs');
    tabsEl.innerHTML = SPEAKER_META.map(sp => `
      <button type="button"
        class="vs-tab ${sp.id === activeSpeakerId ? 'is-active' : ''}"
        data-speaker="${sp.id}"
        style="--hc:${sp.accent}">
        <span class="vs-tab-dot"></span>
        <span class="vs-tab-lbl">${escapeHtml(sp.tab)}</span>
      </button>
    `).join('');
  }

  function renderToolbar() {
    if (!root) return;
    const meta = SPEAKER_META.find(s => s.id === activeSpeakerId) || SPEAKER_META[0];
    const cues = getCuesForSpeaker(activeSpeakerId);
    const recs = cueRecordings[activeSpeakerId] || {};
    const recordedCount = cues.filter(c => recs[c.index]).length;

    const toolbarEl = root.querySelector('#vs-toolbar');
    toolbarEl.style.setProperty('--hc', meta.accent);
    toolbarEl.innerHTML = `
      <div class="vs-mode-group" role="tablist" aria-label="Recording mode">
        <button type="button" class="vs-mode-btn ${activeMode === 'cue' ? 'is-active' : ''}" data-mode="cue">Cue-by-Cue</button>
        <button type="button" class="vs-mode-btn ${activeMode === 'full' ? 'is-active' : ''}" data-mode="full">Full 90s Take</button>
      </div>
      <button type="button" class="vs-dl-all" data-action="download-all" ${recordedCount === 0 ? 'disabled' : ''}>
        Download All Cues (.wav) · ${recordedCount}/${cues.length}
      </button>
    `;
  }

  function renderBody() {
    if (!root) return;
    renderToolbar();

    const meta = SPEAKER_META.find(s => s.id === activeSpeakerId) || SPEAKER_META[0];
    const sc = getSceneForSpeaker(activeSpeakerId);
    const cues = getCuesForSpeaker(activeSpeakerId);
    const bodyEl = root.querySelector('#vs-body');
    bodyEl.style.setProperty('--hc', meta.accent);

    if (!sc) {
      bodyEl.innerHTML = `<div class="vs-summary">Waiting for player timeline…</div>`;
      return;
    }

    const karaokeWords = txt => txt.trim().split(/\s+/).map(w => `<span class="vs-w">${escapeHtml(w)}</span>`).join(' ');

    if (activeMode === 'full') {
      const durMs = Math.max(200, sc.end - sc.start);
      const rec = fullRecordings[activeSpeakerId];
      const key = `${activeSpeakerId}:full`;
      const linesHtml = cues.map(c =>
        `<div class="vs-full-line"><strong>${c.num}.</strong>${karaokeWords(c.text)}</div>`
      ).join('');

      bodyEl.innerHTML = `
        <div class="vs-summary">
          <span>${escapeHtml(meta.short)} · ${escapeHtml(meta.job)}</span>
          <span>Full Take · ${fmtSec(durMs)}</span>
        </div>
        <article class="vs-card ${rec ? 'has-rec' : ''}" data-card-key="${key}">
          <div class="vs-countdown" hidden>3</div>
          <div class="vs-card-top">
            <span class="vs-cue-num">Full 90s Take (${cues.length} cues)</span>
            <span class="vs-cue-dur">${fmtSec(durMs)}</span>
          </div>
          <div class="vs-full-script">${linesHtml}</div>
          <div class="vs-pace">
            <div class="vs-pace-bar"><div class="vs-pace-fill"></div></div>
            <span class="vs-pace-lbl">0.0s / ${fmtSec(durMs)}</span>
          </div>
          <div class="vs-actions">
            <button type="button" class="vs-btn" data-action="preview" data-key="${key}" data-start="${sc.start}" data-dur="${durMs}">Preview Shot</button>
            <button type="button" class="vs-btn vs-btn-rec" data-action="record" data-key="${key}" data-rerecord="${rec ? '1' : '0'}" data-start="${sc.start}" data-dur="${durMs}">${rec ? 'Re-record' : 'Record'}</button>
            <button type="button" class="vs-btn vs-btn-stop" data-action="stop" data-key="${key}" hidden>Stop</button>
            ${rec ? `
              <button type="button" class="vs-btn" data-action="play" data-key="${key}">Play</button>
              <button type="button" class="vs-btn" data-action="download" data-key="${key}">Download (.wav)</button>
            ` : ''}
          </div>
          <div class="vs-status">${rec ? `Recorded (${fmtSec(rec.durationMs)})` : ''}</div>
        </article>
      `;
      return;
    }

    const recs = cueRecordings[activeSpeakerId] || {};
    const recordedCount = cues.filter(c => recs[c.index]).length;

    const cardsHtml = cues.map(c => {
      const rec = recs[c.index];
      const key = `${activeSpeakerId}:cue:${c.index}`;
      return `
        <article class="vs-card ${rec ? 'has-rec' : ''}" data-card-key="${key}">
          <div class="vs-countdown" hidden>3</div>
          <div class="vs-card-top">
            <span class="vs-cue-num">Cue ${c.num} of ${c.total}</span>
            <span class="vs-cue-dur">${fmtSec(c.durMs)}</span>
          </div>
          <p class="vs-cue-text">${karaokeWords(c.text)}</p>
          <div class="vs-pace">
            <div class="vs-pace-bar"><div class="vs-pace-fill"></div></div>
            <span class="vs-pace-lbl">0.0s / ${fmtSec(c.durMs)}</span>
          </div>
          <div class="vs-actions">
            <button type="button" class="vs-btn" data-action="preview" data-key="${key}" data-start="${c.startMs}" data-dur="${c.durMs}">Preview Shot</button>
            <button type="button" class="vs-btn vs-btn-rec" data-action="record" data-key="${key}" data-cue="${c.index}" data-rerecord="${rec ? '1' : '0'}" data-start="${c.startMs}" data-dur="${c.durMs}">${rec ? 'Re-record' : 'Record'}</button>
            <button type="button" class="vs-btn vs-btn-stop" data-action="stop" data-key="${key}" hidden>Stop</button>
            ${rec ? `
              <button type="button" class="vs-btn" data-action="play" data-key="${key}" data-cue="${c.index}">Play</button>
              <button type="button" class="vs-btn" data-action="download" data-key="${key}" data-cue="${c.index}">Download (.wav)</button>
            ` : ''}
          </div>
          <div class="vs-status">${rec ? `Recorded (${fmtSec(rec.durationMs)})` : ''}</div>
        </article>
      `;
    }).join('');

    bodyEl.innerHTML = `
      <div class="vs-summary">
        <span>${escapeHtml(meta.short)} · ${escapeHtml(meta.job)}</span>
        <span>${recordedCount} of ${cues.length} cues recorded</span>
      </div>
      ${cardsHtml}
    `;
  }

  function renderAll() {
    renderTabs();
    renderBody();
  }

  /* ---------- Event Delegation ---------- */
  function onStudioClick(e) {
    const tabBtn = e.target.closest('.vs-tab[data-speaker]');
    if (tabBtn) {
      const nextId = tabBtn.dataset.speaker;
      if (nextId && nextId !== activeSpeakerId) {
        stopPlayback();
        cancelCurrentJob();
        activeSpeakerId = nextId;
        const sc = getSceneForSpeaker(activeSpeakerId);
        if (sc && api) {
          api.pause();
          api.seek(sc.start);
        }
        renderAll();
      }
      return;
    }

    const modeBtn = e.target.closest('.vs-mode-btn[data-mode]');
    if (modeBtn) {
      const nextMode = modeBtn.dataset.mode;
      if (nextMode && nextMode !== activeMode) {
        stopPlayback();
        cancelCurrentJob();
        activeMode = nextMode;
        renderBody();
      }
      return;
    }

    const actionBtn = e.target.closest('[data-action]');
    if (!actionBtn) return;

    const action = actionBtn.dataset.action;
    const key = actionBtn.dataset.key;
    const meta = SPEAKER_META.find(s => s.id === activeSpeakerId) || SPEAKER_META[0];

    if (action === 'download-all') {
      const stitched = stitchSpeakerCuesToWav(activeSpeakerId);
      if (stitched) {
        triggerDownload(stitched, `speaker-${meta.num}-${meta.slug}.wav`);
      }
      return;
    }

    if (action === 'preview') {
      const startMs = Number(actionBtn.dataset.start);
      const durMs = Number(actionBtn.dataset.dur);
      startPreview(key, startMs, durMs);
      return;
    }

    if (action === 'record') {
      const startMs = Number(actionBtn.dataset.start);
      const durMs = Number(actionBtn.dataset.dur);
      const cueIdx = actionBtn.dataset.cue !== undefined ? Number(actionBtn.dataset.cue) : null;
      startRecordFlow(key, activeSpeakerId, cueIdx, startMs, durMs);
      return;
    }

    if (action === 'stop') {
      stopActiveRecording();
      return;
    }

    if (action === 'play') {
      const cueIdx = actionBtn.dataset.cue !== undefined ? Number(actionBtn.dataset.cue) : null;
      const entry = cueIdx === null
        ? fullRecordings[activeSpeakerId]
        : cueRecordings[activeSpeakerId][cueIdx];
      togglePlayRecording(key, entry);
      return;
    }

    if (action === 'download') {
      const cueIdx = actionBtn.dataset.cue !== undefined ? Number(actionBtn.dataset.cue) : null;
      const entry = cueIdx === null
        ? fullRecordings[activeSpeakerId]
        : cueRecordings[activeSpeakerId][cueIdx];
      if (entry && entry.wavBlob) {
        const suffix = cueIdx === null
          ? 'full'
          : `cue-${String(cueIdx + 1).padStart(2, '0')}`;
        triggerDownload(entry.wavBlob, `speaker-${meta.num}-${meta.slug}-${suffix}.wav`);
      }
    }
  }

  /* ---------- Public API ---------- */
  function init(playerApi) {
    api = playerApi || null;
    if (document.body) {
      ensureStudioDom();
      if (openState) renderAll();
    }
  }

  function open() {
    ensureStudioDom();
    openState = true;
    root.classList.add('is-open');
    renderAll();
  }

  function close() {
    stopPlayback();
    cancelCurrentJob();
    openState = false;
    if (root) {
      root.classList.remove('is-open');
    }
  }

  function isOpen() {
    return openState;
  }

  window.VOICE_STUDIO = { init, open, close, isOpen };
})();
