<p align="center">
  <img src="docs/icon.svg" alt="OC-1 ASCII Cassette" width="260" />
</p>

# OC-1

[English](#english) · [Español](#español)

Live site & browser sequencer demo: **<https://lott-campuzano.github.io/oc1-studio/>**

---

<a id="english"></a>
## English

**New to the terminal and coming from Ableton, FL Studio, or GarageBand?**
Start with **[docs/GUIA-PRINCIPIANTES.md](docs/GUIA-PRINCIPIANTES.md)** (Spanish step-by-step guide with zero jargon and DAW ↔ OC-1 equivalents).

A **terminal-based music studio** inspired by **Teenage Engineering** industrial design: 16-step sequencer, ASCII rotary encoders, **dynamic themes** that track your operating system appearance (light/dark), demos stored as **editable `.py` files**, an **Ableton Live bridge via Max for Live**, and **built-in git integration** to clone, commit, and push your projects to GitHub.

**Why OC-1?** *OC* stands for **OpenCode**, the tool used to build it (code, docs, and publishing produced with AI); the silhouette and functional color accents pay tribute to Teenage Engineering hardware.

![OC-1](docs/captura-tui.svg)

```text
● OC-1   demo: chip_boy   ·   140 BPM   ·   e minor   ·   ■   ·   white   ·   LIVE 07/16
 ┌ TRACKS ───────┐ ┌ SECUENCIADOR ─────────────────────────┐ ┌ ENCODERS ─┐
 │ ● kick · kick │ │ PISTA │ 1  2  3  4  5  6 …            │ │ REVERB    │
 │ ● pulse · sq  │ │ ● kick│ kick ~ ~ ~ kick ~ kick …      │ │ ╭───╮ 18% │
 │ ● arp · pluck │ │ ● arp │ e4 b4 e5 ~ d5 b4 g4 …         │ │ DELAY     │
 └───────────────┘ └───────────────────────────────────────┘ └───────────┘
```

### Installation

```bash
git clone https://github.com/Lott-Campuzano/oc1-studio.git
cd oc1-studio
python3 -m venv .venv
.venv/bin/pip install -e .          # single dependency: textual
```

Requirements: Python ≥ 3.10, git (optional), system audio player (`afplay` on macOS, `aplay`/`paplay` on Linux, PowerShell on Windows), and Ableton Live with Max for Live for `LIVE` bridge mode.

### Usage

```bash
oc1studio                                  # launch TUI (or: python -m oc1studio)
oc1studio play demos/demo_chip_boy.py      # render and play locally
oc1studio code demos/demo_acid_808.py      # print generated Strudel code
oc1studio strudel demos/demo_acid_808.py   # open strudel.cc with demo loaded
oc1studio strudel --page demo.py           # local player with embedded Strudel REPL
oc1studio new "my-beat" [--chip]           # create demos/my-beat.py
oc1studio live demos/demo_acid_808.py      # headless LIVE bridge (Ableton)
oc1studio list                             # list demos
```

#### TUI Keybindings

| Key | Action |
|---|---|
| `space` | ▶/■ render + play (local) |
| `v` | LIVE on/off (Ableton via Max) |
| `s` | save demo as `.py` |
| `l` | open demo |
| `e` | open in **strudel.cc** (share) |
| `w` | local web player with Strudel |
| `g` | **git** panel |
| `o` | settings (appearance, accent color, UDP ports…) |
| `a` / `d` | add / delete track |
| `t` | apply preset to track |
| `c` | cycle TE color accent |
| `↑/↓` on encoder | turn encoder |
| `⏎` on track or cell | edit pattern |
| `q` | quit |

Press `Ctrl+P` to open Textual's command palette.

### Dynamic Themes

In Settings (`o`) → **APARIENCIA**: `auto (sistema)` · `oscuro` · `claro`.
In `auto` mode, the interface detects your OS light/dark preference (macOS `AppleInterfaceStyle`; GNOME via `gsettings`) and switches automatically every 5 seconds. Every accent (orange, blue, green, white) has a matching light "OC-1 field" variant with warm off-white surfaces and graphite ink.

### Demos Are Editable `.py` Files

```python
from oc1studio.demo import Demo, Track

demo = Demo(
    title="chip_boy",
    bpm=140,
    key="e", scale="minor",
    style="chip",                      # 'clean' | 'chip' (8-bit computer sound)
    tracks=[
        Track(name="pulse", sound="square",
              pattern="e2 ~ e2 e3 ~ e2 ~ d2 ~ e2 ~ g2 ~ e2 ~ b2 ~", gain=0.6),
    ],
    fx={"reverb": 0, "delay": 0.22, "drive": 0.15, "volume": 0.9},
)
```

* `pattern`: **one token per 16th note**; `~` or `.` = rest.
* Notes: `c3`, `c#3` (sharp), `bb3` (flat). Drums: `kick snare hat clap`.
* Sounds: `sine square saw tri pluck bell fm noise kick snare hat clap`.

### Two Sound Styles

* `style="clean"`: classic oscillators, analog kick, comb reverb.
* `style="chip"` (**old computer / 8-bit**): 25% duty pulses, 1-bit noise, square-wave kick, ~7 kHz clock decimation, 24-level quantization, and Game Boy-style echo. In Strudel this translates to square waves with `.coarse(8).crush(4)`.

### Ableton Live Bridge (Max for Live)

OC-1 acts as the **sequencer + interface**, while Ableton plays whichever instruments are loaded on your track. Communication runs over localhost UDP:

```text
OC-1 → Max : "oc1 note <midi> <vel>"   (drums mapped to GM: kick 36, snare 38, hat 42, clap 39)
Max → OC-1 : "oc1 clock <0-15>"        (16th-note clock synced to Live's transport)
```

#### One-Time Setup (~2 min)

1. In Ableton: create a MIDI track → drop an empty **Max MIDI Effect**.
2. Open its patcher; in Max: File → Open → `max/oc1-studio-bridge.maxpat`; select all (`⌘A`), copy (`⌘C`), paste into the device patcher, and save (`⌘S`). (You can also load the `.maxpat` directly as the device patcher.)
3. In OC-1 press `v` (LIVE) — or run `oc1studio live <demo.py>` headless.
4. Hit **Play** in Ableton: the 16th-note clock arrives over UDP and OC-1 sends each step's notes through the device's `midiout` into your track's synth or drum rack.

Inside the Max patch: `udpreceive 7647 → route oc1 → route note → makenote 150 → pack → midiformat → midiout`, and clock: `transport → round 120 → change → expr (int($f1/120.) % 16) → prepend oc1 clock → udpsend 127.0.0.1 7648`. Ports are configurable in Settings (`o`).

### Git / GitHub

```bash
oc1studio git init                                   # turn folder into a git repo
oc1studio git add-remote origin https://github.com/your-user/oc1-demos.git
oc1studio git commit -m "demo: chip_boy"             # add -A + commit
oc1studio git push                                   # push to GitHub
oc1studio git pull                                   # pull remote changes
oc1studio git clone https://github.com/someone/demos.git
```

Inside the TUI (`g` key): **STATUS / COMMIT / PUSH / PULL / REMOTE / CLONE / INIT / LOG**, plus optional **auto-commit on save** in Settings. GitHub authentication works via HTTPS token or SSH.

### Why Textual Instead of OpenTUI?

[OpenTUI](https://opentui.com) is TypeScript/Zig and cannot run directly inside a Python process, so the interface uses **Textual** to recreate the hardware aesthetic: rotary ASCII encoders, TE-style key buttons, light/dark themes per accent, and automatic system theme polling.

### Landing Page & Interactive Web Demo

The static landing page and browser WebAudio sequencer demo live in [`docs/`](docs/) and are published at **<https://lott-campuzano.github.io/oc1-studio/>** (unified from the former `oc1-studio-landing` repository).

### Credits

Built with **GLM-5.3-Flash-Free** and **[OpenCode](https://opencode.ai)**: coded, designed, documented, and published with AI — you bring the music. 🎛️

### Documentation & Help

- **Full manual (Getting Started → Troubleshooting):** [`docs/DOCUMENTACION.md`](docs/DOCUMENTACION.md)
- **Interactive Help page:** <https://lott-campuzano.github.io/oc1-studio/ayuda.html>
- **Contact (only official channels):**
  - Open a GitHub Issue: <https://github.com/Lott-Campuzano/oc1-studio/issues/new>
  - Email: <mailto:lott-campuzano@proton.me> (`lott-campuzano@proton.me`)

### Project Structure

```text
oc1studio/
├── app.py           TUI interface (Textual, TE aesthetic, dynamic themes)
├── cli.py           CLI entrypoint (play/code/strudel/new/live/git)
├── demo.py          Demo/Track model (clean|chip) + .py save/load
├── synth.py         local synth engine: oscillators + 8-bit chip → WAV → player
├── strudel.py       Strudel codegen (with coarse/crush) + share + local player
├── live_bridge.py   UDP bridge ↔ Max for Live (notes + clock)
├── system_theme.py  OS light/dark theme detection
├── gitops.py        git helpers: init/clone/commit/push/pull/remotes
├── settings.py      ~/.oc1studio/config.json
└── theme.py         Teenage Engineering palette (dark and light themes)
max/oc1-studio-bridge.maxpat   Max for Live bridge patch
demos/                         editable .py demos
docs/                          static landing page (GitHub Pages) + GUIA-PRINCIPIANTES.md
```

---

<a id="español"></a>
## Español

**¿Nuevo con la terminal y vienes de Ableton/FL/GarageBand?**
Empieza por **[docs/GUIA-PRINCIPIANTES.md](docs/GUIA-PRINCIPIANTES.md)** — instalación y uso paso a paso, sin jerga, con equivalencias DAW ↔ OC-1.

Sitio web y demo interactivo del secuenciador: **<https://lott-campuzano.github.io/oc1-studio/>**

Estudio de música **en la terminal** con estética inspirada en **Teenage Engineering**: secuenciador de 16 pasos, encoders ASCII, **temas dinámicos** que siguen la apariencia de tu sistema (claro/oscuro), demos guardados como **archivos `.py` editables**, **puente a Ableton Live vía Max for Live** y **integración git** para clonar, guardar cambios y subirlos a GitHub.

**¿Por qué OC-1?** *OC* por **OpenCode**, la herramienta con la que fue creado (código, docs y publicación, hechos por IA); la silueta y los colores son un homenaje a la estética de TE.

### Instalación

```bash
git clone https://github.com/Lott-Campuzano/oc1-studio.git
cd oc1-studio
python3 -m venv .venv
.venv/bin/pip install -e .          # única dependencia: textual
```

Requisitos: Python ≥ 3.10, git (opcional), reproductor del sistema (`afplay` en macOS, `aplay/paplay` en Linux, PowerShell en Windows) y, para el modo LIVE, Ableton Live con Max for Live.

### Uso

```bash
oc1studio                                  # interfaz TUI (o: python -m oc1studio)
oc1studio play demos/demo_chip_boy.py      # renderiza y suena (sintetizador local)
oc1studio code demos/demo_acid_808.py      # imprime el código Strudel
oc1studio strudel demos/demo_acid_808.py   # abre strudel.cc con el demo cargado
oc1studio strudel --page demo.py           # player local con REPL Strudel embebido
oc1studio new "mi-beat" [--chip]           # crea demos/mi-beat.py
oc1studio live demos/demo_acid_808.py      # puente LIVE headless (Ableton)
oc1studio list                             # lista los demos
```

#### Teclas de la TUI

| Tecla | Acción |
|---|---|
| `espacio` | ▶/■ render + play (local) |
| `v` | LIVE on/off (Ableton vía Max) |
| `s` | guardar demo como `.py` |
| `l` | abrir demo |
| `e` | abrir en **strudel.cc** (share) |
| `w` | player local con Strudel (web) |
| `g` | panel **git** |
| `o` | ajustes (apariencia, color, puertos…) |
| `a` / `d` | añadir / borrar pista |
| `t` | aplicar preset a la pista |
| `c` | cambiar acento de color (TE) |
| `↑/↓` en encoder | girar el encoder |
| `⏎` en la pista o celda | editar patrón |
| `q` | salir |

`Ctrl+P` abre la paleta de comandos de Textual.

### Temas dinámicos

En Ajustes (`o`) → **APARIENCIA**: `auto (sistema)` · `oscuro` · `claro`.
En `auto`, la interfaz detecta el modo claro/oscuro de tu sistema (macOS `AppleInterfaceStyle`; GNOME vía `gsettings`) y cambia solo, sondeando cada 5 s. Cada acento (naranja, azul, verde, blanco) tiene su variante clara estilo "OC-1 field": fondo blanco hueso y tinta grafito.

### Los demos son archivos `.py` editables

```python
from oc1studio.demo import Demo, Track

demo = Demo(
    title="chip_boy",
    bpm=140,
    key="e", scale="minor",
    style="chip",                      # 'clean' | 'chip' (computadora vieja)
    tracks=[
        Track(name="pulse", sound="square",
              pattern="e2 ~ e2 e3 ~ e2 ~ d2 ~ e2 ~ g2 ~ e2 ~ b2 ~", gain=0.6),
    ],
    fx={"reverb": 0, "delay": 0.22, "drive": 0.15, "volume": 0.9},
)
```

* `pattern`: **un token por semicorchea**; `~` o `.` = silencio.
* Notas: `c3`, `c#3` (sostenido), `bb3` (bemol). Percusión: `kick snare hat clap`.
* Sonidos: `sine square saw tri pluck bell fm noise kick snare hat clap`.

### Dos estilos de sonido

* `style="clean"`: osciladores clásicos, kick analógico, reverb de comb.
* `style="chip"` (**computadora vieja / 8-bit**): pulsos con duty del 25 %, ruido de 1 bit, kick de onda cuadrada, decimación del reloj a ~7 kHz, cuantización a 24 niveles y eco tipo Game Boy. En Strudel se traduce a ondas cuadradas con `.coarse(8).crush(4)` (verificado en el REPL).

### Puente a Ableton Live (Max for Live)

OC-1 actúa como **secuenciador + interfaz**, y Ableton suena los instrumentos que pongas en la pista. Comunicación por UDP (localhost):

```text
OC-1 → Max : "oc1 note <midi> <vel>"   (percusión mapeada a GM: kick 36, snare 38, hat 42, clap 39)
Max → OC-1 : "oc1 clock <0-15>"        (reloj de 16avos sincronizado con el transporte de Live)
```

#### Montaje (una vez, ~2 min)

1. En Ableton: pista MIDI → añade un **Max MIDI Effect** vacío.
2. Abre su patcher; en Max: File → Open → `max/oc1-studio-bridge.maxpat`; selecciona todo (`⌘A`), copia (`⌘C`), pégalo en el patcher del dispositivo y guarda el dispositivo (`⌘S`). (También puedes cargar el `.maxpat` como patcher del dispositivo directamente.)
3. En OC-1 pulsa `v` (LIVE) — o ejecuta `oc1studio live <demo.py>` para usarlo sin interfaz.
4. Dale **play** en Ableton: el reloj de 16avos llega por UDP y OC-1 envía las notas de cada paso → suenan por el `midiout` del dispositivo, con el instrumento que tengas cargado en esa pista (sintetizador, drum rack…).

Qué hace el dispositivo Max: `udpreceive 7647 → route oc1 → route note → makenote 150 → pack → midiformat → midiout`, y el reloj: `transport → round 120 → change → expr (int($f1/120.) % 16) → prepend oc1 clock → udpsend 127.0.0.1 7648`. Los puertos se cambian en Ajustes (`o`).

### Git / GitHub

```bash
oc1studio git init                                   # convierte la carpeta en repo
oc1studio git add-remote origin https://github.com/tu-usuario/oc1-demos.git
oc1studio git commit -m "demo: chip_boy"             # add -A + commit
oc1studio git push                                   # almacena en GitHub
oc1studio git pull                                   # baja cambios
oc1studio git clone https://github.com/alguien/demos.git
```

En la TUI (tecla `g`): **STATUS / COMMIT / PUSH / PULL / REMOTE / CLONE / INIT / LOG**, y en Ajustes el **auto-commit al guardar** versiona cada cambio de tus demos. Autenticación GitHub: HTTPS + token o SSH.

### ¿OpenTUI?

[OpenTUI](https://opentui.com) es TypeScript/Zig y no corre dentro de un programa Python, así que la interfaz usa **Textual** recreando la estética: encoders ASCII giratorios, botones de tecla estilo TE, temas claro/oscuro por acento y sondeo del tema del sistema.

### Landing y demo web

La landing estática con el secuenciador WebAudio interactivo vive ahora en [`docs/`](docs/) y se publica en **<https://lott-campuzano.github.io/oc1-studio/>** (unificada desde el antiguo repositorio `oc1-studio-landing`).

### Créditos

Hecho con **GLM-5.3-Flash-Free** y **[OpenCode](https://opencode.ai)**: codificado, diseñado, documentado y publicado por IA — la música la pones tú. 🎛️

### Documentación y Ayuda

- **Manual completo (Getting Started → Problemas y soluciones):** [`docs/DOCUMENTACION.md`](docs/DOCUMENTACION.md)
- **Página de ayuda interactiva:** <https://lott-campuzano.github.io/oc1-studio/ayuda.html>
- **Contacto (únicos medios oficiales):**
  - Abrir un Issue en GitHub: <https://github.com/Lott-Campuzano/oc1-studio/issues/new>
  - Correo electrónico: <mailto:lott-campuzano@proton.me> (`lott-campuzano@proton.me`)

### Estructura

```text
oc1studio/
├── app.py           interfaz TUI (Textual, estética TE, temas dinámicos)
├── cli.py           línea de comandos (play/code/strudel/new/live/git)
├── demo.py          modelo Demo/Track (style clean|chip) + .py save/load
├── synth.py         motor local: osciladores + chip 8-bit → WAV → player
├── strudel.py       codegen Strudel (con coarse/crush) + share + player local
├── live_bridge.py   puente UDP ↔ Max for Live (notas + reloj)
├── system_theme.py  detección claro/oscuro del sistema
├── gitops.py        git: init/clone/commit/push/pull/remotes
├── settings.py      ~/.oc1studio/config.json
└── theme.py         paleta Teenage Engineering (temas oscuros y claros)
max/oc1-studio-bridge.maxpat   dispositivo Max for Live listo para pegar
demos/                         tus demos (.py)
docs/                          landing estática (GitHub Pages) + GUIA-PRINCIPIANTES.md
```
