# OC-1 — Documentación completa (Getting Started → Problemas y soluciones)

> Manual de autoservicio para instalar **OC-1**, usar la TUI Textual, el secuenciador de 16 pasos, la síntesis chiptune 8-bit, Strudel, el puente UDP con Ableton Live (Max for Live) y la demo Web Audio sin soporte externo.

- **Sitio web y demo interactiva:** <https://lott-campuzano.github.io/oc1-studio/>
- **Página de ayuda interactiva:** <https://lott-campuzano.github.io/oc1-studio/ayuda.html>
- **Guía rápida previa:** [`docs/GUIA-PRINCIPIANTES.md`](GUIA-PRINCIPIANTES.md)
- **Repositorio:** <https://github.com/Lott-Campuzano/oc1-studio>
- **Licencia:** MIT

---

## 1. Descripción y arquitectura

**OC-1** es un estudio musical en la terminal escrito en **Python 3.10+** con **Textual**. Combina un secuenciador de 16 pasos, síntesis local (clean + chiptune 8-bit → WAV), generación de código Strudel, un puente UDP bidireccional hacia Ableton Live (mediante `max/oc1-studio-bridge.maxpat`) y demos editables en archivos `.py` versionables con `git`.

```text
oc1-studio/
├── pyproject.toml                   # Metadatos y dependencias (Python >= 3.10, textual >= 1.0)
├── oc1studio/
│   ├── app.py                       # Interfaz TUI Textual y temas dinámicos
│   ├── cli.py                       # CLI: play / code / strudel / new / live / git
│   ├── demo.py                      # Modelo Demo/Track (style clean|chip) y carga/guardado .py
│   ├── synth.py                     # Motor local: osciladores + chip 8-bit → WAV → reproductor
│   ├── strudel.py                   # Codegen Strudel (coarse/crush) + share + reproductor
│   ├── live_bridge.py               # Puente UDP ↔ Max for Live (notas + reloj)
│   ├── system_theme.py              # Detección de tema claro/oscuro del sistema
│   ├── gitops.py                    # Integración git (init/clone/commit/push/pull/remotes)
│   ├── settings.py                  # Configuración local en ~/.oc1studio/config.json
│   └── theme.py                     # Paletas estilo hardware Teenage Engineering
├── max/oc1-studio-bridge.maxpat     # Dispositivo Max for Live
├── demos/                           # Tus demos musicales (.py)
└── docs/
    ├── index.html                   # Landing + Hardware Demo Web Audio
    ├── ayuda.html                   # Centro de ayuda interactivo (autoservicio)
    ├── DOCUMENTACION.md             # Este manual completo
    └── GUIA-PRINCIPIANTES.md        # Guía introductoria
```

---

## 2. Getting Started (Inicio rápido)

### Requisitos

- **Python 3.10 o superior** (`python3 --version`).
- **Textual ≥ 1.0** (se instala con el paquete).
- **Reproductor de audio del sistema** (ej. `aplay` / `paplay` / `ffplay` / `afplay` / PowerShell SoundPlayer según tu SO).
- **Opcional:** Ableton Live 10–12 + Max for Live para el puente UDP; `git` para versionar demos.

### Instalación local en entorno virtual (recomendado)

```bash
# 1. Clonar el repositorio
git clone https://github.com/Lott-Campuzano/oc1-studio.git
cd oc1-studio

# 2. Crear y activar entorno virtual
python3 -m venv .venv
source .venv/bin/activate       # Windows PowerShell: .venv\Scripts\Activate.ps1

# 3. Instalar en modo editable
pip install -e .

# 4. Abrir la interfaz TUI
oc1studio
```

### Verificar que todo funciona

```bash
python3 -m oc1studio.cli --help
python3 -m compileall oc1studio
```

También puedes abrir la landing web localmente sin instalar Python: basta abrir `docs/index.html` con un servidor estático (`python3 -m http.server -d docs 4173`) para probar los encoders DSP y el secuenciador Web Audio.

---

## 3. Configuración y puente Ableton Live

- La configuración de usuario vive en `~/.oc1studio/config.json` (`settings.py`).
- El tema claro/oscuro de la TUI se detecta automáticamente desde el sistema (`system_theme.py`).
- En la web demo, la preferencia de tema se guarda en `localStorage` bajo `oc1:landing:theme:v1`.
- Para conectar con Ableton Live:
  1. Arrastra `max/oc1-studio-bridge.maxpat` a una pista MIDI en Ableton Live.
  2. Asegúrate de que el firewall local permita tráfico UDP en `127.0.0.1` en el puerto configurado.
  3. Ejecuta el comando de puente `live` desde la CLI de OC-1.

---

## 4. Guía de uso diario

```bash
# Lanzar TUI completa
oc1studio

# Comandos rápidos CLI
oc1studio new mi-tema.py
oc1studio play demos/ejemplo.py
oc1studio strudel demos/ejemplo.py
oc1studio live
oc1studio git status
```

En la landing web (`https://lott-campuzano.github.io/oc1-studio/`):
- Pulsa **Play** para inicializar `AudioContext` en el navegador.
- Arrastra o usa rueda/flechas sobre los encoders (`CUTOFF`, `RESO`, `DRIVE`, `CRUSH`, etc.) y observa el osciloscopio OLED en tiempo real.

---

## 5. Problemas comunes y soluciones (sin necesidad de soporte)

### 1. Los knobs / demo Web Audio en la web no producen sonido
- **Causa:** Los navegadores bloquean el `AudioContext` hasta que hay una interacción directa del usuario o la pestaña está silenciada.
- **Solución:**
  1. Pulsa primero el botón **Play** (no basta mover un encoder).
  2. Verifica el volumen del sistema y que la pestaña no esté silenciada.
  3. En móvil (iOS/Android), desactiva el modo silencio físico.
- **Verificación:** El osciloscopio OLED dibuja una forma de onda activa en movimiento.

### 2. `oc1studio: command not found` tras `pip install -e .`
- **Causa:** El entorno virtual no está activado o la carpeta de scripts de Python no está en el `PATH`.
- **Solución:**
  1. Activa `.venv` (`source .venv/bin/activate` o `.venv\Scripts\Activate.ps1`).
  2. O ejecuta directamente `python3 -m oc1studio`.
- **Verificación:** `which oc1studio` apunta dentro de `.venv/bin/`.

### 3. La TUI se ve rota o con bordes desalineados en la terminal
- **Causa:** Ventana demasiado pequeña o terminal sin soporte completo Unicode / truecolor.
- **Solución:**
  1. Agranda la terminal (mínimo recomendado: 100×30 caracteres).
  2. Usa una terminal moderna (Windows Terminal, Kitty, Alacritty, WezTerm, iTerm2, GNOME Terminal).
- **Verificación:** Todos los paneles y pasos del secuenciador se dibujan sin recortarse.

### 4. No hay audio al reproducir un demo `.py` en local (CLI/TUI)
- **Causa:** No se encuentra un reproductor de audio del sistema para el WAV generado por `synth.py`.
- **Solución:**
  1. En Linux instala `ffmpeg` (`ffplay`) o `alsa-utils` (`aplay`) / `pulseaudio-utils` (`paplay`).
  2. En macOS `afplay` viene preinstalado.
  3. Comprueba que tu dispositivo de salida esté activo.
- **Verificación:** El archivo WAV se reproduce sin errores de comando no encontrado.

### 5. El puente UDP hacia Ableton Live no envía notas
- **Causa:** Dispositivo Max for Live no cargado, puerto distinto o firewall bloqueando UDP loopback.
- **Solución:**
  1. Carga `max/oc1-studio-bridge.maxpat` en una pista MIDI activa con monitorización en `In` o `Auto`.
  2. Verifica que el puerto configurado en `~/.oc1studio/config.json` coincida con el dispositivo Max.
  3. Comprueba que ningún firewall bloquee tráfico UDP local en `127.0.0.1`.
- **Verificación:** Los pasos del secuenciador disparan actividad MIDI en la pista de Ableton.

### 6. Error al cargar o guardar un demo `.py`
- **Causa:** Error de sintaxis Python al editar el demo manualmente o permisos de escritura en `demos/`.
- **Solución:**
  1. Ejecuta `python3 -m py_compile demos/<tu-archivo>.py` para localizar la línea exacta.
  2. Corrige el error de sintaxis o compara con un archivo recién creado (`oc1studio new prueba.py`).
- **Verificación:** `py_compile` devuelve código `0` sin mensajes.

### 7. Los comandos `git` dentro de OC-1 fallan
- **Causa:** No existe repositorio inicializado o faltan credenciales/remoto de `git`.
- **Solución:**
  1. Comprueba `git status` y `git remote -v` en tu terminal.
  2. Configura `user.name` y `user.email` si es tu primer commit en la máquina.
- **Verificación:** `git status` responde sin errores de configuración.

### 8. `~/.oc1studio/config.json` quedó corrupto
- **Causa:** Edición manual con JSON inválido.
- **Solución:**
  1. Haz respaldo: `cp ~/.oc1studio/config.json ~/.oc1studio/config.json.bak`.
  2. Elimina `~/.oc1studio/config.json` y vuelve a abrir `oc1studio` para regenerar valores seguros por defecto.
- **Verificación:** OC-1 arranca normalmente con la configuración limpia.

### Checklist de autodiagnóstico (5 pasos)
1. ¿Ejecutas Python 3.10+ dentro de `.venv` activado?
2. ¿Tienes `textual >= 1.0` instalado (`python3 -c "import textual; print(textual.__version__)"`)?
3. ¿Pasa `python3 -m compileall oc1studio` sin errores?
4. ¿Tu terminal mide al menos 100×30 y soporta Unicode/color?
5. ¿Comprobaste el archivo demo con `python3 -m py_compile`?

---

## 6. Contacto oficial (únicos medios)

| Canal | Enlace / Dirección | Qué incluir |
| --- | --- | --- |
| **GitHub Issue** | <https://github.com/Lott-Campuzano/oc1-studio/issues/new> | Versión de Python, terminal usada, sistema operativo y traceback completo |
| **Correo electrónico** | [lott-campuzano@proton.me](mailto:lott-campuzano@proton.me) | Asunto `[oc1-studio] ...` y descripción clara para reproducirlo |

---

Hecho con <3 por [Lott Campuzano](https://lott-campuzano.vercel.app/)
