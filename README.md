<div align="center">

# OC-1 STUDIO

**A terminal music studio inspired by Teenage Engineering: 16-step sequencer, ASCII rotary encoders, 8-bit chiptune & Strudel export, Ableton Max for Live bridge, and Git-versioned `.py` songs.**

[![Landing Page](https://img.shields.io/badge/Website-oc1--studio.vercel.app-ff5300?style=flat-square&logo=vercel&logoColor=white)](https://oc1-studio.vercel.app/)
[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![Textual TUI](https://img.shields.io/badge/TUI-Textual-18181B?style=flat-square)](https://textual.textualize.io/)
[![Ableton M4L](https://img.shields.io/badge/Ableton-Max%20for%20Live-00A8FF?style=flat-square)](#ableton-live-bridge-max-for-live)
[![License](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)](LICENSE)

**English** · [Español](docs/README.es.md) · [Beginner's Guide (ES)](docs/GUIA-PRINCIPIANTES.md)

</div>

---

![OC-1 STUDIO TUI](docs/captura-tui.svg)

```text
● OC-1 STUDIO   demo: chip_boy   ·   140 BPM   ·   e minor   ·   ■   ·   white   ·   LIVE 07/16
 ┌ TRACKS ───────┐ ┌ SEQUENCER ────────────────────────────┐ ┌ ENCODERS ─┐
 │ ● kick · kick │ │ TRACK │ 1  2  3  4  5  6 …            │ │ REVERB    │
 │ ● pulse · sq  │ │ ● kick│ kick ~ ~ ~ kick ~ kick …      │ │ ╭───╮ 18% │
 │ ● arp · pluck │ │ ● arp │ e4 b4 e5 ~ d5 b4 g4 …         │ │ DELAY     │
 └───────────────┘ └───────────────────────────────────────┘ └───────────┘
```

> **Why OC-1?** *OC* stands for **OpenCode**, the AI-assisted coding workflow used to build it; its silhouette and color palette pay tribute to Teenage Engineering's iconic hardware.

## Installation

```bash
git clone https://github.com/Lott-Campuzano/oc1-studio.git
cd oc1-studio
python3 -m venv .venv
.venv/bin/pip install -e .          # single dependency: textual
```

**Requirements:** Python ≥ 3.10, `git` (optional), a system audio player (`afplay` on macOS, `aplay`/`paplay` on Linux, PowerShell on Windows), and Ableton Live with Max for Live for `LIVE` bridge mode.

## CLI Usage

```bash
oc1studio                                  # launch TUI (or: python -m oc1studio)
oc1studio play demos/demo_chip_boy.py      # render & play via built-in synth
oc1studio code demos/demo_acid_808.py      # print generated Strudel code
oc1studio strudel demos/demo_acid_808.py   # open demo directly in strudel.cc
oc1studio strudel --page demo.py           # local web player with embedded Strudel REPL
oc1studio new "my-beat" [--chip]           # scaffold demos/my-beat.py
oc1studio live demos/demo_acid_808.py      # headless LIVE bridge to Ableton
oc1studio list                             # list available demos
```

### TUI Keybindings

| Key | Action |
| --- | --- |
| `Space` | ▶/■ render + play locally |
| `v` | Toggle LIVE mode (Ableton via Max for Live) |
| `s` / `l` | Save demo as `.py` / load demo |
| `e` / `w` | Open in **strudel.cc** / local Strudel web player |
| `g` | Open **Git** panel (`STATUS / COMMIT / PUSH / PULL / CLONE / LOG`) |
| `o` | Settings (appearance, color accent, UDP ports, auto-commit) |
| `a` / `d` | Add / delete track |
| `t` / `c` | Apply track preset / cycle TE color accent |
| `↑` / `↓` on encoder | Turn rotary encoder |
| `Enter` on track/cell | Edit step pattern |
| `q` | Quit (`Ctrl+P` opens Textual's command palette) |

## Dynamic System Themes

In Settings (`o`) → **APPEARANCE**: `auto (system)` · `dark` · `light`. In `auto` mode, OC-1 STUDIO polls your OS theme every 5 seconds (macOS `AppleInterfaceStyle` & GNOME `gsettings`). Every color accent (orange, blue, green, white) includes an **"OC-1 field"** light variant on bone white and graphite ink.

## Songs Are Editable `.py` Files

```python
from oc1studio.demo import Demo, Track

demo = Demo(
    title="chip_boy",
    bpm=140,
    key="e", scale="minor",
    style="chip",                      # 'clean' | 'chip' (retro 8-bit computer)
    tracks=[
        Track(name="pulse", sound="square",
              pattern="e2 ~ e2 e3 ~ e2 ~ d2 ~ e2 ~ g2 ~ e2 ~ b2 ~", gain=0.6),
    ],
    fx={"reverb": 0, "delay": 0.22, "drive": 0.15, "volume": 0.9},
)
```

- **Two Sound Engines:** `style="clean"` (classic oscillators, analog kick, comb reverb) and `style="chip"` (25% duty pulse, 1-bit noise, ~7 kHz clock decimation, 24-level quantization, Game Boy echo — translated to `.coarse(8).crush(4)` in Strudel).
- **Sounds:** `sine`, `square`, `saw`, `tri`, `pluck`, `bell`, `fm`, `noise`, `kick`, `snare`, `hat`, `clap`.

## Ableton Live Bridge (Max for Live)

OC-1 STUDIO acts as a hardware-style sequencer while Ableton plays any instrument or drum rack on the track over localhost UDP:

```text
OC-1 → Max : "oc1 note <midi> <vel>"   (GM drum map: kick 36, snare 38, hat 42, clap 39)
Max → OC-1 : "oc1 clock <0-15>"        (16th-note clock synced to Live's transport)
```

1. Create a MIDI track in Ableton and drop an empty **Max MIDI Effect** onto it.
2. Open `max/oc1-studio-bridge.maxpat` in Max, copy/paste it into the device patcher, and save.
3. Press `v` in OC-1 STUDIO (or run `oc1studio live <demo.py>`) and hit **Play** in Ableton.

## Git / GitHub Workflow

```bash
oc1studio git init
oc1studio git add-remote origin https://github.com/your-user/oc1-demos.git
oc1studio git commit -m "demo: chip_boy"
oc1studio git push
```

## Project Structure

```text
oc1studio/
├── app.py           # Textual TUI (TE aesthetic & dynamic themes)
├── cli.py           # CLI entrypoints (play/code/strudel/new/live/git)
├── demo.py          # Demo/Track model (clean|chip) + .py loader/saver
├── synth.py         # Local synth engine (oscillators + 8-bit chip → WAV)
├── strudel.py       # Strudel codegen, share links & local REPL player
├── live_bridge.py   # UDP ↔ Max for Live bridge (notes + clock)
├── system_theme.py  # OS light/dark mode detection
├── gitops.py        # Built-in Git operations
├── settings.py      # ~/.oc1studio/config.json
└── theme.py         # Teenage Engineering light & dark palettes
max/oc1-studio-bridge.maxpat
demos/
```

## License

MIT © 2026 [Lott Campuzano](https://github.com/Lott-Campuzano) — Built with **GLM-5.3-Flash-Free** and **[OpenCode](https://opencode.ai)**.
