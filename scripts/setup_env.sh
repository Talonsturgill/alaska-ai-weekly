#!/usr/bin/env bash
# Alaska.Ai Dispatch routine — environment setup (idempotent, cached by the routine env).
# Point the routine's Environment > "Setup script" at:   bash scripts/setup_env.sh
# Installs everything the engine needs. Fonts are committed in the repo (no download).
set -uo pipefail

# ffmpeg
command -v ffmpeg >/dev/null 2>&1 || { apt-get update -qq && apt-get install -y -qq ffmpeg; }

# The delivered-credit gate reads actual text pixels. Use the native macOS
# recognizer, or install the Linux OCR backend before spending a render.
if [ "$(uname -s)" = Darwin ] && command -v swift >/dev/null 2>&1; then
  echo "setup_env: credit OCR uses macOS Vision"
elif ! command -v tesseract >/dev/null 2>&1; then
  if command -v apt-get >/dev/null 2>&1; then
    apt-get update -qq && apt-get install -y -qq tesseract-ocr || exit 1
  else
    echo "setup_env: credit OCR requires macOS Swift/Vision or tesseract" >&2
    exit 1
  fi
fi

# python deps (only install if missing)
python3 -c "import PIL,numpy,scipy,matplotlib,edge_tts,soundfile,yaml" >/dev/null 2>&1 \
  || python3 -m pip install --break-system-packages -q pillow numpy scipy matplotlib edge-tts soundfile pyyaml
# `import PIL` passes on a shadowing copy whose C core can't load (10-20 and 10-21 lost a render
# and encode to it at build_evidence). Prove the core loads, repair ahead of the shadow, or stop.
python3 "$(dirname "${BASH_SOURCE[0]}")/pillow_check.py" --repair \
  || { echo "setup_env: Pillow can't load its C core; build_evidence would die after the render" >&2; exit 1; }
# librosa + faster_whisper: the Gemini VO pipeline's soundcheck (scripts/vo_soundcheck.py
# pitch-variance gate) imports librosa, and scripts/vo_synth_gemini.py's whole-file forced
# alignment imports faster_whisper, both under the SYSTEM python3 (not the voice venv). They
# were silently missing from this env, so vo_synth_gemini crashed at the soundcheck stage on
# 2026-07-20 AFTER paying for 4 Gemini takes. Same silent-missing-dep class as the 07-18
# faster_whisper/resemblyzer gap. Idempotent top-up so it never recurs:
python3 -c "import librosa, faster_whisper" >/dev/null 2>&1 \
  || python3 -m pip install --break-system-packages -q librosa faster_whisper \
  || echo "setup_env: WARN librosa/faster_whisper install failed (Gemini VO soundcheck/align will break)"
# 2026-12-05: PyAV 19 removed the `metadata_errors` argument that faster-whisper 1.2.1's decode_audio
# passes to av.open, so the soundcheck crashed with a TypeError after paying for the takes. Pin av
# below 19 whenever the installed one can't decode for faster-whisper. Idempotent.
python3 -c "import av,sys; sys.exit(0 if int(av.__version__.split('.')[0]) < 19 else 1)" >/dev/null 2>&1 \
  || python3 -m pip install --break-system-packages -q "av>=13,<19" \
  || echo "setup_env: WARN could not pin av<19 (faster-whisper decode_audio will raise TypeError)"
# Machine pass 2026-11-28 (hf-whisper-rate-limit): 11-26 paid for three Gemini takes, then died on a
# Hugging Face 429 fetching faster-whisper-small mid-synth. Fill the cache here, with backoff, before
# anything is paid for. Best effort: a WARN, never a setup failure.
python3 "$(dirname "${BASH_SOURCE[0]}")/whisper_prefetch.py" || echo "setup_env: WARN faster-whisper models not cached; the VO synth will fetch them mid-run"
# num2words: vo_soundcheck.py's WER canonicalizer converts digit tokens (heard: "4,700",
# "50") to their spelled-out word form (reference script: "four thousand seven hundred",
# "fifty") so a correct read doesn't get penalized for spelling numbers differently than
# it says them. THIRD instance of the silent-missing-dep class (07-18 faster_whisper/
# resemblyzer, 07-20 librosa/faster_whisper, now this): with num2words absent,
# _canon_token's ImportError is swallowed by a bare except and every digit token is left
# unconverted, silently inflating WER on every number-heavy script (2026-07-22: 3 straight
# real takes scored 0.081-0.144, just over/near the 0.08 ceiling, purely from this, not
# from an actual bad read). Standard pip install builds a docopt wheel that fails under
# this env's patched setuptools (same class of failure as the voice-venv chatterbox
# install below); --no-deps skips it since num2words' core `num2words()` function does
# not need docopt at import or call time (only its bundled CLI script does).
python3 -c "import num2words" >/dev/null 2>&1 \
  || python3 -m pip install --break-system-packages -q --no-deps num2words \
  || echo "setup_env: WARN num2words install failed (WER canonicalizer will under-count digit tokens, inflating WER on number-heavy scripts)"
# Gemini and Remotion are the current production path. Retired renderers and
# local voice fallbacks are opt-in; installing them on every Mac run repeatedly
# fails on unsupported wheels even when every production dependency is ready.
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VENV_DIR="$REPO_DIR/.venv-voice"
VOICE_PY="$VENV_DIR/bin/python"
if [ "${DISPATCH_INSTALL_LEGACY_STACK:-0}" = "1" ]; then
# DIMENSIONAL ENGINE (3D): taichi is the primary renderer (CPU JIT, ~0.45s/frame @1080x1920)
python3 -c "import taichi" >/dev/null 2>&1 \
  || pip install --break-system-packages -q taichi
# bpy = Blender-as-module for Workbench mesh renders + Cycles hero bakes (large wheel, best-effort)
python3 -c "import bpy" >/dev/null 2>&1 \
  || pip install --break-system-packages -q bpy || true
# software-GL for bpy Workbench headless (llvmpipe); best-effort
ldconfig -p 2>/dev/null | grep -q libEGL.so.1 \
  || { apt-get update -qq && apt-get install -y -qq libegl1 libgl1 libgles2 libgl1-mesa-dri; } || true
# kokoro (preset-voice fallback, Apache-2.0) — larger; install if missing
python3 -c "import kokoro" >/dev/null 2>&1 \
  || pip install --break-system-packages -q kokoro || true

# ---- OWNER-VOICE CLONE STACK (publish primary; see config/voices.yaml) ----
# Chatterbox (MIT, the engine Voicebox bundles) in a DEDICATED VENV because the
# Debian-patched system setuptools breaks the antlr4 sdist build (install_layout
# AttributeError) under the system python. Run VO builds with $VOICE_PY.
# Proven on this env 2026-07-14: torch 2.6.0+cpu, weights pull from HF fine.
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VENV_DIR="$REPO_DIR/.venv-voice"
VOICE_PY="$VENV_DIR/bin/python"
if [ ! -x "$VOICE_PY" ] || ! "$VOICE_PY" -c "import chatterbox" >/dev/null 2>&1; then
  python3 -m venv "$VENV_DIR" \
    && "$VENV_DIR/bin/pip" install -q -U pip wheel \
    && "$VENV_DIR/bin/pip" install -q "setuptools<81" \
    && "$VENV_DIR/bin/pip" install -q chatterbox-tts edge-tts soundfile scipy numpy \
         faster_whisper resemblyzer \
         --extra-index-url https://download.pytorch.org/whl/cpu \
    || echo "setup_env: WARN voice venv install failed (kokoro/edge fallback will be used)"
fi
# faster_whisper (vo_qc.py's WER gate) and resemblyzer (its speaker-similarity gate)
# are separate packages from chatterbox-tts and were silently missing from this
# install line until 2026-07-18 (the venv "existed" per the chatterbox import check,
# so subsequent runs never re-installed them). Idempotent top-up on every run:
"$VOICE_PY" -c "import faster_whisper, resemblyzer" >/dev/null 2>&1 \
  || "$VENV_DIR/bin/pip" install -q faster_whisper resemblyzer \
  || echo "setup_env: WARN faster_whisper/resemblyzer install failed (vo_qc.py QC gates will break)"
# setuptools<81 matters: resemble-perth (chatterbox's watermarker) imports
# pkg_resources, removed in newer setuptools -> PerthImplicitWatermarker=None crash.
"$VOICE_PY" -c "import setuptools,pkg_resources" >/dev/null 2>&1 \
  || "$VENV_DIR/bin/pip" install -q "setuptools<81" || true

# rclone (token-safe video upload -> one-click download link)
command -v rclone >/dev/null 2>&1 || { curl -fsSL https://rclone.org/install.sh | bash || true; }

else
  echo "setup_env: using Gemini/Remotion; legacy stack skipped (opt in with DISPATCH_INSTALL_LEGACY_STACK=1)"
fi

# edge-tts TLS: append the system + agent-proxy CA bundles to certifi (idempotent)
# — for BOTH pythons (system + voice venv); aiohttp/hf_hub read certifi, not SSL_CERT_FILE.
for PYBIN in python3 "$VOICE_PY"; do
  [ -x "$(command -v "$PYBIN" 2>/dev/null || echo "$PYBIN")" ] || continue
  "$PYBIN" - <<'PY' || true
import certifi, os
for src in ("/etc/ssl/certs/ca-certificates.crt", "/root/.ccr/ca-bundle.crt"):
    if os.path.exists(src):
        cur=open(certifi.where(),"rb").read(); add=open(src,"rb").read()
        if add[:160] not in cur: open(certifi.where(),"ab").write(b"\n"+add)
print("certifi CA ok:", certifi.where())
PY
done
# START FOLDER SETTINGS (2026-12-17). The Dispatch routine checks out three repositories, so the session
# starts in /home/user and this repo's .claude/settings.json (400K compaction window, Opus lock, worklog
# hook) never loads. Copy them into /home/user/.claude/settings.json. Cloud only; never fails setup.
python3 "$(dirname "${BASH_SOURCE[0]}")/primary_settings.py" || true
echo "setup_env: ready"

# AUTO-PUSH GUARDRAIL (2026-07-21): the container is ephemeral and reclaimed on inactivity;
# a run once lost a fully-built video because work was committed but never pushed. Activate the
# tracked post-commit hook so EVERY commit on a run branch auto-mirrors to origin. core.hooksPath
# is repo-local (not carried by a fresh clone), so we re-apply it here on every fresh container.
if [ -f .githooks/post-commit ]; then
  chmod +x .githooks/post-commit 2>/dev/null || true
  git config core.hooksPath .githooks 2>/dev/null || true
  echo "setup_env: auto-push post-commit hook activated (core.hooksPath=.githooks)"
fi

# NODE / REMOTION deps for the video engine. The fresh clone has no node_modules; without this
# the render step fails with "remotion: not found" on every fresh container. Idempotent.
if [ -f video-engine/package.json ]; then
  if [ ! -x video-engine/node_modules/.bin/remotion ]; then
    ( cd video-engine && npm install --no-audit --no-fund ) \
      && echo "setup_env: video-engine node deps installed" \
      || echo "setup_env: WARN npm install failed (render will break)"
  fi
fi

# GIT IDENTITY (2026-10-17). A fresh routine container commits as noreply@anthropic.com, which the
# repo forbids (CLAUDE.md authorship rule) and which preflight and upload_video.py refuse. Commits here are
# the owner's, so take the owner's identity from the last non-merge commit on origin/main (nothing is
# hardcoded) whenever the configured one is empty or an Anthropic address. The auto-push hook publishes
# every commit at once, so this has to be right before the first commit of the run.
# Bot authors (dependabot and friends) are skipped (2026-11-18: four dependabot merges topped main and
# the run was about to commit as dependabot[bot]).
_email="$(git config user.email 2>/dev/null || true)"
case "$_email" in
  ""|*anthropic.com*|*"[bot]"*)
    _oe="$(git log origin/main --no-merges -50 --format='%ae' 2>/dev/null | grep -v -e '\[bot\]' -e 'anthropic.com' | head -1 || true)"
    _on="$(git log origin/main --no-merges -50 --format='%an|%ae' 2>/dev/null | grep -v -e '\[bot\]' -e 'anthropic.com' | head -1 | cut -d'|' -f1 || true)"
    if [ -n "$_oe" ] && [ -n "$_on" ]; then
      git config user.email "$_oe"; git config user.name "$_on"
      echo "setup_env: git identity set to the owner's ($_on) for this run's commits"
    else
      echo "setup_env: WARN could not derive the owner's git identity from origin/main"
    fi
    ;;
esac
