<div align="center">

# OC-1 STUDIO

**A music studio that lives in your terminal, because DAWs clearly weren't distracting enough.**  
16-step sequencer, ASCII knobs, 8-bit chiptune, Strudel export, Ableton Max for Live bridge, and `.py` songs you can actually `git push`.

[![Website](https://img.shields.io/badge/Website-oc1--studio.vercel.app-ff5300?style=flat-square&logo=vercel&logoColor=white)](https://oc1-studio.vercel.app/)
[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![Textual](https://img.shields.io/badge/TUI-Textual-18181B?style=flat-square)](https://textual.textualize.io/)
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

> **Why "OC-1"?** *OC* is for **OpenCode** (the AI tool I built this with), and the hardware colors and silhouette are an unapologetic love letter to Teenage Engineering.

## Install

```bash
git clone https://github.com/Lott-Campuzano/oc1-studio.git
cd oc1-studio
python3 -m venv .venv
.venv/bin/pip install -e .          # only dependency: textual
```

You'll need Python 3.10+, a system audio player (`afplay` on macOS, `aplay`/`paplay` on Linux, PowerShell on Windows), `git` if you want versioned beats, and Ableton Live with Max for Live if you want to use `LIVE` mode.

## Commands

```bash
oc1studio                                  # open the TUI (or: python -m oc1studio)
oc1studio play demos/demo_chip_boy.py      # render and play on the local synth
oc1studio code demos/demo_acid_808.py      # print Strudel code
oc1studio strudel demos/demo_acid_808.py   # launch directly on strudel.cc
oc1studio strudel --page demo.py           # local web player with Strudel REPL
oc1studio new "my-beat" [--chip]           # create demos/my-beat.py
oc1studio live demos/demo_acid_808.py      # headless LIVE bridge to Ableton
oc1studio list                             # list your demos
```

### TUI shortcuts

| Key | What it does |
| --- | --- |
| `Space` | ▶/■ render and play locally |
| `v` | Toggle LIVE mode (Ableton via Max for Live) |
| `s` / `l` | Save `.py` demo / load demo |
| `e` / `w` | Open in **strudel.cc** / local web player |
| `g` | Open the **Git** panel (`STATUS / COMMIT / PUSH / PULL / CLONE / LOG`) |
| `o` | Settings (theme, color accent, UDP ports, auto-commit) |
| `a` / `d` | Add / delete track |
| `t` / `c` | Track preset / cycle TE color accent |
| `↑` / `↓` on encoder | Turn the ASCII knob |
| `Enter` on track/cell | Edit pattern |
| `q` | Quit (`Ctrl+P` opens Textual's command palette) |

## Themes that follow your OS

Open Settings (`o`) → **APPEARANCE** and pick `auto`, `dark`, or `light`. On `auto`, it checks your OS every 5 seconds (macOS `AppleInterfaceStyle` and GNOME `gsettings`) and flips between dark studio mode and bone-white "OC-1 field" mode automatically.

## Songs are just `.py` files

No opaque binary project files that corrupt right before you save:

```python
from oc1studio.demo import Demo, Track

demo = Demo(
    title="chip_boy",
    bpm=140,
    key="e", scale="minor",
    style="chip",                      # 'clean' | 'chip' (old-computer 8-bit)
    tracks=[
        Track(name="pulse", sound="square",
              pattern="e2 ~ e2 e3 ~ e2 ~ d2 ~ e2 ~ g2 ~ e2 ~ b2 ~", gain=0.6),
    ],
    fx={"reverb": 0, "delay": 0.22, "drive": 0.15, "volume": 0.9},
)
```

- **Two engines:** `clean` (classic oscillators, analog-style kick, comb reverb) and `chip` (25% pulse duty, 1-bit noise, ~7 kHz decimation, 24-level crush, Game Boy echo; maps to `.coarse(8).crush(4)` in Strudel).
- **Sounds:** `sine`, `square`, `saw`, `tri`, `pluck`, `bell`, `fm`, `noise`, `kick`, `snare`, `hat`, `clap`.

## Ableton Live bridge (Max for Live)

Let OC-1 sequence while Ableton plays whatever synth or drum rack you have loaded, talking over localhost UDP:

```text
OC-1 -> Max : "oc1 note <midi> <vel>"   (GM drums: kick 36, snare 38, hat 42, clap 39)
Max -> OC-1 : "oc1 clock <0-15>"        (16th-note clock synced to Live's transport)
```

1. Drop an empty **Max MIDI Effect** onto a MIDI track in Ableton.
2. Open `max/oc1-studio-bridge.maxpat` in Max, copy/paste everything into the device patcher, and save.
3. Hit `v` in OC-1 STUDIO (or run `oc1studio live <demo.py>`) and press **Play** in Ableton.

## Version your beats with Git

```bash
oc1studio git init
oc1studio git add-remote origin https://github.com/your-user/oc1-demos.git
oc1studio git commit -m "demo: chip_boy"
oc1studio git push
```

## Layout

```text
oc1studio/
├── app.py           # Textual TUI
├── cli.py           # CLI entrypoints
├── demo.py          # Demo/Track model + .py save/load
├── synth.py         # Local synth + 8-bit chip engine
├── strudel.py       # Strudel export + local REPL player
├── live_bridge.py   # UDP <-> Max for Live bridge
├── system_theme.py  # OS light/dark watcher
├── gitops.py        # Built-in git commands
├── settings.py      # ~/.oc1studio/config.json
└── theme.py         # TE light & dark palettes
max/oc1-studio-bridge.maxpat
demos/
```

## License

MIT © 2026 [Lott Campuzano](https://github.com/Lott-Campuzano). Built with GLM-5.3-Flash-Free and [OpenCode](https://opencode.ai) — the AI wrote the plumbing, you write the music.
