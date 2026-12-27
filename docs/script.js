/* ==========================================================================
   OC-1 · Interactive Sequencer + Real Web Audio DSP Bus + OLED Oscilloscope
   DSP Chain: Voices -> WaveShaper (Drive) -> Dry + Delay + Reverb IR -> Master Gain -> Analyser -> Compressor -> Out
   ========================================================================== */
(() => {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const THEME_KEY = "oc1:landing:theme:v1";
  const SEQ_KEY = "oc1:landing:seq:v1";
  const KNOB_KEY = "oc1:landing:dsp:v1";
  const ARC_LEN = 188.5; // 270 deg of r=40 circumference (251.33)

  const debounce = (fn, ms = 250) => {
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
  };

  function toast(msg) {
    const root = $("#toast-root") || document.body;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    root.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 260); }, 2000);
  }

  function loadJson(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }

  /* ── 1 · Theme toggle ── */
  const themeBtn = $("#theme-toggle");
  const themeLabel = $(".theme-label", themeBtn || document);
  function syncThemeUi() {
    const current = document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    if (themeLabel) themeLabel.textContent = current.toUpperCase();
    if (themeBtn) themeBtn.setAttribute("aria-pressed", String(current === "dark"));
  }
  syncThemeUi();
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const current = document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem(THEME_KEY, next); } catch {}
      document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
        m.setAttribute("content", next === "dark" ? "#0d1117" : "#f2f2ee");
        m.removeAttribute("media");
      });
      syncThemeUi();
    });
  }

  /* ── 2 · Feature cards ── */
  const FEATURES = [
    { t: "tema · sistema", d: "Claro aluminio y oscuro GitHub con acentos hardware naranja, azul, verde y ámbar.", ex: "appearance: auto   # sigue al sistema" },
    { t: "ableton live", d: "Puente Max for Live por UDP local: notas MIDI y reloj de 16avos sincronizado con el DAW.", ex: "oc1 note 36 110  ->  udp:7647" },
    { t: "chiptune 8-bit", d: "Pulsos al 25 %, ruido de 1 bit, saturación suave y eco tipo consola portátil.", ex: ".coarse(8).crush(4)   # strudel" },
    { t: "strudel repl", d: "Tu demo se abre en strudel.cc lista para experimentar en vivo con tus patrones.", ex: "oc1studio strudel demo.py" },
    { t: "demos · py", d: "Cada canción es un archivo Python editable y versionable con git.", ex: 'Track(name="pulse",\n  pattern="e2 ~ e3 ~ ...")' },
    { t: "git integrado", d: "init, clone, commit, push y pull desde la propia TUI con auto-commit.", ex: "oc1studio git push" },
  ];
  const cardsEl = $("#cards");
  if (cardsEl) {
    FEATURES.forEach((c, i) => {
      const art = document.createElement("article");
      art.className = "card";
      const head = document.createElement("header");
      head.className = "card-head";
      const num = document.createElement("span");
      num.className = "card-num";
      num.textContent = String(i + 1).padStart(2, "0");
      const h4 = document.createElement("h4");
      h4.textContent = c.t;
      head.append(num, h4);
      const p = document.createElement("p");
      p.textContent = c.d;
      const pre = document.createElement("pre");
      const code = document.createElement("code");
      code.textContent = c.ex;
      pre.append(code);
      art.append(head, p, pre);
      cardsEl.appendChild(art);
    });
  }

  /* ── 3 · Real Web Audio DSP Bus ── */
  const dspParams = { reverb: 18, delay: 22, drive: 15, vol: 90 };
  const savedKnobs = loadJson(KNOB_KEY);
  if (savedKnobs) {
    ["reverb", "delay", "drive", "vol"].forEach((k) => {
      if (typeof savedKnobs[k] === "number" && Number.isFinite(savedKnobs[k])) {
        dspParams[k] = Math.max(0, Math.min(100, Math.round(savedKnobs[k])));
      }
    });
  }
  const persistKnobs = debounce(() => {
    try { localStorage.setItem(KNOB_KEY, JSON.stringify(dspParams)); } catch {}
  }, 200);

  let audioCtx = null;
  let busInput = null;
  let driveNode = null;
  let driveComp = null;
  let delayNode = null;
  let delayFeedback = null;
  let delayWet = null;
  let reverbNode = null;
  let reverbWet = null;
  let masterGain = null;
  let analyser = null;
  let noiseBuffer = null;

  function makeDriveCurve(amountPct) {
    const k = 1 + (amountPct / 100) * 14;
    const n = 1024;
    const curve = new Float32Array(n);
    const norm = Math.tanh(k);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(k * x) / norm;
    }
    return curve;
  }

  function makeReverbImpulse(ctx, seconds = 1.8, decay = 2.6) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const ir = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return ir;
  }

  function getBpm() {
    const el = $("#seq-bpm");
    const v = el ? parseInt(el.value, 10) : 140;
    return Number.isFinite(v) ? Math.max(60, Math.min(220, v)) : 140;
  }

  function syncDspNodes() {
    if (!audioCtx) return;
    const t = audioCtx.currentTime;
    const dottedEighth = Math.min(1.5, (60 / getBpm()) * 0.75);

    driveNode.curve = makeDriveCurve(dspParams.drive);
    // Gentle makeup attenuation as drive increases
    driveComp.gain.setTargetAtTime(1 - (dspParams.drive / 100) * 0.25, t, 0.02);

    delayNode.delayTime.setTargetAtTime(dottedEighth, t, 0.04);
    delayFeedback.gain.setTargetAtTime((dspParams.delay / 100) * 0.58, t, 0.02);
    delayWet.gain.setTargetAtTime((dspParams.delay / 100) * 0.55, t, 0.02);

    reverbWet.gain.setTargetAtTime((dspParams.reverb / 100) * 0.65, t, 0.03);
    masterGain.gain.setTargetAtTime((dspParams.vol / 100) * 0.85, t, 0.02);
  }

  function ensureAudio() {
    if (audioCtx) {
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      return audioCtx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();

    busInput = audioCtx.createGain();
    driveNode = audioCtx.createWaveShaper();
    driveNode.oversample = "2x";
    driveComp = audioCtx.createGain();

    const dryGain = audioCtx.createGain();
    dryGain.gain.value = 0.85;

    delayNode = audioCtx.createDelay(2.0);
    delayFeedback = audioCtx.createGain();
    delayWet = audioCtx.createGain();

    reverbNode = audioCtx.createConvolver();
    reverbNode.buffer = makeReverbImpulse(audioCtx, 1.8, 2.5);
    reverbWet = audioCtx.createGain();

    masterGain = audioCtx.createGain();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 1024;

    const comp = audioCtx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.ratio.value = 4;

    // Noise buffer for hi-hat
    noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 0.25, audioCtx.sampleRate);
    const nd = noiseBuffer.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    // Routing graph
    busInput.connect(driveNode);
    driveNode.connect(driveComp);

    driveComp.connect(dryGain);
    dryGain.connect(masterGain);

    driveComp.connect(delayNode);
    delayNode.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayNode.connect(delayWet);
    delayWet.connect(masterGain);

    driveComp.connect(reverbNode);
    reverbNode.connect(reverbWet);
    reverbWet.connect(masterGain);

    masterGain.connect(analyser);
    analyser.connect(comp);
    comp.connect(audioCtx.destination);

    syncDspNodes();
    return audioCtx;
  }

  function triggerVoice(row, time) {
    const ctx = ensureAudio();
    if (!ctx || !busInput) return;
    if (row === "kick") {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(150, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
      g.gain.setValueAtTime(0.95, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
      osc.connect(g);
      g.connect(busInput);
      osc.start(time);
      osc.stop(time + 0.23);
    } else if (row === "pulse") {
      const notes = [164.81, 196.0, 220.0, 246.94, 329.63, 293.66];
      const freq = notes[(currentStep + (state.pulse[currentStep] ? 0 : 1)) % notes.length];
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(freq, time);
      g.gain.setValueAtTime(0.18, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
      osc.connect(g);
      g.connect(busInput);
      osc.start(time);
      osc.stop(time + 0.15);
    } else if (row === "hat") {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 6500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.26, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
      src.connect(hp);
      hp.connect(g);
      g.connect(busInput);
      src.start(time);
      src.stop(time + 0.06);
    }
  }

  /* ── 4 · Rotary Encoders (270 deg travel, drag, Shift, wheel, keys, dblclick reset) ── */
  let lastTouchedKnob = null;

  function buildArcTicks(g) {
    if (!g) return;
    const ns = "http://www.w3.org/2000/svg";
    for (let i = 0; i <= 10; i++) {
      const deg = 135 + (i / 10) * 270;
      const rad = (deg * Math.PI) / 180;
      const r1 = 44.5;
      const r2 = i % 5 === 0 ? 47.5 : 46.5;
      const line = document.createElementNS(ns, "line");
      line.setAttribute("x1", (48 + Math.cos(rad) * r1).toFixed(2));
      line.setAttribute("y1", (48 + Math.sin(rad) * r1).toFixed(2));
      line.setAttribute("x2", (48 + Math.cos(rad) * r2).toFixed(2));
      line.setAttribute("y2", (48 + Math.sin(rad) * r2).toFixed(2));
      g.appendChild(line);
    }
  }

  function renderKnob(unit, val) {
    const clamped = Math.max(0, Math.min(100, Math.round(val)));
    const key = unit.dataset.knob;
    dspParams[key] = clamped;

    const angle = -135 + (clamped / 100) * 270;
    unit.style.setProperty("--angle", `${angle}deg`);

    const fill = $(".arc-fill", unit);
    if (fill) {
      fill.style.strokeDashoffset = String((ARC_LEN * (1 - clamped / 100)).toFixed(2));
    }

    const knob = $(".knob", unit);
    if (knob) {
      knob.setAttribute("aria-valuenow", String(clamped));
      knob.setAttribute("aria-valuetext", `${clamped}%`);
    }

    const out = $("output", unit);
    if (out) {
      if (key === "vol") {
        const db = clamped === 0 ? "-∞" : `${(20 * Math.log10(clamped / 100)).toFixed(1)}dB`;
        out.textContent = `${clamped}%`;
        out.title = db;
      } else {
        out.textContent = `${clamped}%`;
      }
    }

    syncDspNodes();
    persistKnobs();
    return clamped;
  }

  function bindKnobs() {
    $$(".knob-unit").forEach((unit) => {
      const key = unit.dataset.knob;
      const def = parseInt(unit.dataset.default || "50", 10);
      const knob = $(".knob", unit);
      buildArcTicks($(".arc-ticks", unit));
      let val = renderKnob(unit, dspParams[key] ?? def);

      let dragging = false;
      let startY = 0;
      let startVal = val;

      knob.addEventListener("pointerdown", (e) => {
        dragging = true;
        startY = e.clientY;
        startVal = dspParams[key];
        lastTouchedKnob = { label: key.toUpperCase(), value: startVal, until: performance.now() + 1800 };
        knob.setPointerCapture(e.pointerId);
        e.preventDefault();
      });

      knob.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const mult = e.shiftKey ? 0.25 : 0.75;
        val = renderKnob(unit, startVal + (startY - e.clientY) * mult);
        lastTouchedKnob = { label: key.toUpperCase(), value: val, until: performance.now() + 1800 };
      });

      const stopDrag = (e) => {
        if (!dragging) return;
        dragging = false;
        try { knob.releasePointerCapture(e.pointerId); } catch {}
      };
      knob.addEventListener("pointerup", stopDrag);
      knob.addEventListener("pointercancel", stopDrag);

      knob.addEventListener("dblclick", () => {
        val = renderKnob(unit, def);
        lastTouchedKnob = { label: `${key.toUpperCase()} RESET`, value: val, until: performance.now() + 1500 };
        toast(`${key.toUpperCase()} → ${def}%`);
      });

      knob.addEventListener("wheel", (e) => {
        e.preventDefault();
        const step = e.shiftKey ? 1 : 4;
        val = renderKnob(unit, dspParams[key] + (e.deltaY < 0 ? step : -step));
        lastTouchedKnob = { label: key.toUpperCase(), value: val, until: performance.now() + 1500 };
      }, { passive: false });

      knob.addEventListener("keydown", (e) => {
        const step = e.shiftKey ? 1 : 5;
        if (e.key === "ArrowUp" || e.key === "ArrowRight") {
          val = renderKnob(unit, dspParams[key] + step); e.preventDefault();
        } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
          val = renderKnob(unit, dspParams[key] - step); e.preventDefault();
        } else if (e.key === "Home") {
          val = renderKnob(unit, 0); e.preventDefault();
        } else if (e.key === "End") {
          val = renderKnob(unit, 100); e.preventDefault();
        }
        lastTouchedKnob = { label: key.toUpperCase(), value: val, until: performance.now() + 1500 };
      });
    });
  }

  /* ── 5 · 16-Step Sequencer ── */
  const ROWS = [
    { id: "kick", name: "kick", dot: "dot-orange" },
    { id: "pulse", name: "pulse", dot: "dot-blue" },
    { id: "hat", name: "hat", dot: "dot-green" },
  ];
  const PRESETS = [
    { name: "1 · chip_boy", kick: [1,0,0,0, 1,0,1,0, 1,0,0,0, 1,0,0,0], pulse: [1,0,1,1, 0,1,0,1, 1,0,1,0, 0,1,0,1], hat: [1,1,1,0, 1,0,1,1, 1,0,1,1, 1,0,1,1] },
    { name: "2 · acid_808", kick: [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0], pulse: [1,0,1,0, 0,1,0,1, 1,0,1,0, 0,1,0,1], hat: [0,1,0,1, 0,1,0,1, 0,1,0,1, 0,1,0,1] },
    { name: "3 · vacío", kick: Array(16).fill(0), pulse: Array(16).fill(0), hat: Array(16).fill(0) },
  ];

  const state = { kick: PRESETS[0].kick.slice(), pulse: PRESETS[0].pulse.slice(), hat: PRESETS[0].hat.slice() };
  const cellEls = { kick: [], pulse: [], hat: [] };
  let playing = false;
  let timer = null;
  let currentStep = 0;

  const grid = $("#seq-grid");
  const ruler = $("#seq-ruler");
  const playBtn = $("#seq-play");
  const bpmInput = $("#seq-bpm");
  const stepOut = $("#seq-step");
  const ledEl = $("#deck-led");
  const statusText = $("#deck-status-text");

  const persistSeq = debounce(() => {
    try { localStorage.setItem(SEQ_KEY, JSON.stringify({ state, bpm: getBpm() })); } catch {}
  }, 250);

  function buildGrid() {
    if (ruler) {
      ruler.innerHTML = "";
      for (let i = 1; i <= 16; i++) {
        const sp = document.createElement("span");
        sp.textContent = String(i).padStart(2, "0");
        ruler.appendChild(sp);
      }
    }
    if (!grid) return;
    grid.innerHTML = "";
    ROWS.forEach((row) => {
      const rowEl = document.createElement("div");
      rowEl.className = "seq-row";
      const label = document.createElement("span");
      label.className = "seq-name";
      label.innerHTML = `<span class="dot ${row.dot}"></span>${row.name}`;
      const stepsWrap = document.createElement("div");
      stepsWrap.className = "seq-steps";
      cellEls[row.id] = [];
      for (let i = 0; i < 16; i++) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "step" + (i % 4 === 0 ? " beat" : "");
        btn.dataset.row = row.id;
        btn.dataset.step = String(i);
        btn.setAttribute("aria-label", `${row.name} paso ${i + 1}`);
        btn.setAttribute("aria-pressed", "false");
        btn.addEventListener("click", () => {
          state[row.id][i] = state[row.id][i] ? 0 : 1;
          paintGrid();
          persistSeq();
        });
        stepsWrap.appendChild(btn);
        cellEls[row.id].push(btn);
      }
      rowEl.append(label, stepsWrap);
      grid.appendChild(rowEl);
    });
  }

  function paintGrid() {
    ROWS.forEach((r) => {
      cellEls[r.id].forEach((btn, i) => {
        const on = Boolean(state[r.id][i]);
        btn.classList.toggle("on", on);
        btn.classList.toggle("now", playing && i === currentStep);
        btn.setAttribute("aria-pressed", String(on));
      });
    });
  }

  function renderPresets() {
    const host = $("#seq-presets");
    if (!host) return;
    host.innerHTML = "";
    PRESETS.forEach((p, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "preset-btn" + (idx === 0 ? " active" : "");
      btn.textContent = p.name;
      btn.addEventListener("click", () => {
        state.kick = p.kick.slice();
        state.pulse = p.pulse.slice();
        state.hat = p.hat.slice();
        $$(".preset-btn", host).forEach((b) => b.classList.toggle("active", b === btn));
        paintGrid();
        persistSeq();
      });
      host.appendChild(btn);
    });
  }

  function tick() {
    const ctx = ensureAudio();
    const now = ctx ? ctx.currentTime : 0;
    ROWS.forEach((r) => {
      if (state[r.id][currentStep]) triggerVoice(r.id, now);
    });
    if (stepOut) stepOut.textContent = `${String(currentStep + 1).padStart(2, "0")}/16`;
    paintGrid();
    currentStep = (currentStep + 1) % 16;
    const ms = (60 / getBpm() / 4) * 1000;
    timer = setTimeout(tick, ms);
  }

  function togglePlay() {
    playing = !playing;
    if (playBtn) {
      playBtn.classList.toggle("is-playing", playing);
      playBtn.setAttribute("aria-pressed", String(playing));
      playBtn.textContent = playing ? "■ Stop" : "▶ Play";
    }
    if (ledEl) ledEl.classList.toggle("is-live", playing);
    if (statusText) statusText.textContent = playing ? "PLAYING" : "STANDBY";
    if (playing) {
      ensureAudio();
      currentStep = 0;
      tick();
    } else {
      clearTimeout(timer);
      timer = null;
      if (stepOut) stepOut.textContent = "--/16";
      paintGrid();
    }
  }

  /* ── 6 · OLED Oscilloscope ── */
  function startOled() {
    const canvas = $("#oled-scope");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const wave = new Uint8Array(512);
    let phase = 0;

    function draw() {
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = "#070b0f";
      ctx.fillRect(0, 0, w, h);

      // Grilla OLED
      ctx.strokeStyle = "rgba(94, 234, 212, 0.12)";
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();

      // Waveform (live analyser or clean harmonic standby line)
      ctx.strokeStyle = playing ? "#5eead4" : "#38bdf8";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      if (playing && analyser) {
        analyser.getByteTimeDomainData(wave);
        for (let i = 0; i < wave.length; i++) {
          const x = (i / (wave.length - 1)) * w;
          const y = (wave[i] / 255) * h;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
      } else {
        phase += 0.04;
        const amp = 4 + (dspParams.drive / 100) * 18;
        for (let x = 0; x <= w; x += 4) {
          const y = h / 2 + Math.sin(x * 0.03 + phase) * amp * Math.cos(x * 0.008);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      // Readout overlay
      ctx.fillStyle = "#94a3b8";
      ctx.font = "12px monospace";
      const label =
        lastTouchedKnob && performance.now() < lastTouchedKnob.until
          ? `${lastTouchedKnob.label}: ${lastTouchedKnob.value}%`
          : `BPM ${getBpm()}  ·  REV ${dspParams.reverb}%  DLY ${dspParams.delay}%  DRV ${dspParams.drive}%  VOL ${dspParams.vol}%`;
      ctx.fillText(label, 14, 22);

      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  /* ── 7 · Terminal Tabs & Copy ── */
  function bindTermTabs() {
    const tabs = $$(".term-tab");
    const panels = $$(".term-panel");
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const targetId = tab.getAttribute("aria-controls");
        tabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", String(active));
          t.tabIndex = active ? 0 : -1;
        });
        panels.forEach((p) => { p.hidden = p.id !== targetId; });
      });
    });
    const copyAll = $("#copy-all-btn");
    if (copyAll) {
      copyAll.addEventListener("click", async () => {
        const activePanel = panels.find((p) => !p.hidden) || panels[0];
        const cmds = activePanel ? $$("[data-copy]", activePanel).map((b) => b.dataset.copy).join("\n") : "";
        try { await navigator.clipboard.writeText(cmds); toast("Bloque copiado"); } catch { toast("No se pudo copiar"); }
      });
    }
  }

  function bindCopy() {
    $$("[data-copy]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(btn.dataset.copy); toast("Copiado"); } catch { toast("No se pudo copiar"); }
      });
    });
  }

  function bindNav() {
    const links = $$(".nav a[data-section]");
    const map = Object.fromEntries(links.map((l) => [l.dataset.section, l]));
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting && map[en.target.id]) {
          links.forEach((l) => l.classList.remove("active"));
          map[en.target.id].classList.add("active");
        }
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    links.forEach((l) => {
      const s = document.getElementById(l.dataset.section);
      if (s) obs.observe(s);
    });
  }

  function init() {
    const savedSeq = loadJson(SEQ_KEY);
    if (savedSeq?.state) {
      ROWS.forEach((r) => {
        if (Array.isArray(savedSeq.state[r.id]) && savedSeq.state[r.id].length === 16) {
          state[r.id] = savedSeq.state[r.id].map(Boolean).map(Number);
        }
      });
      if (bpmInput && savedSeq.bpm) bpmInput.value = String(savedSeq.bpm);
    }
    buildGrid();
    paintGrid();
    renderPresets();
    if (playBtn) playBtn.addEventListener("click", togglePlay);
    if (bpmInput) bpmInput.addEventListener("input", () => { syncDspNodes(); persistSeq(); });
    bindKnobs();
    bindTermTabs();
    bindCopy();
    bindNav();
    startOled();

    const helpFilter = document.getElementById("help-filter");
    const helpClear = document.getElementById("help-clear");
    const helpCount = document.getElementById("help-count");
    const helpEmpty = document.getElementById("help-empty");
    const helpItems = Array.from(document.querySelectorAll("[data-help-item]"));
    function updateHelpFilter() {
      if (!helpFilter || !helpItems.length) return;
      const q = helpFilter.value.trim().toLowerCase();
      let visible = 0;
      helpItems.forEach((item) => {
        const match = !q || item.textContent.toLowerCase().includes(q);
        item.hidden = !match;
        if (match) visible += 1;
        if (q && match) item.open = true;
      });
      if (helpCount) {
        helpCount.textContent =
          visible === 1 ? "1 solución disponible" : `${visible} soluciones disponibles`;
      }
      if (helpEmpty) helpEmpty.hidden = visible > 0;
    }
    if (helpFilter && helpItems.length) {
      helpFilter.addEventListener("input", updateHelpFilter);
      if (helpClear) {
        helpClear.addEventListener("click", () => {
          helpFilter.value = "";
          updateHelpFilter();
          helpFilter.focus();
        });
      }
    }
  }

  init();
})();
