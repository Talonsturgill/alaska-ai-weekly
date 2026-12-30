#!/usr/bin/env python3
"""EXPRESSIVE VO SYNTH (Gemini native TTS) — the delivery upgrade.

Reads out/dispatch/vo_direction.json (produced by the vo-director agent following
docs/craft/VO_DIRECTION.md): the assembled expressive prompt + the per-line spoken
script + the inline tags used. Then:

  1. Renders N takes of the WHOLE passage in ONE call each (natural sentence-to-
     sentence flow), model gemini-3.1-flash-tts-preview, voice Sulafat. Retries on
     the random 500 "text-instead-of-audio" error; fails over to
     gemini-2.5-pro-preview-tts and gemini-2.5-flash-preview-tts after repeated
     provider failures.
  2. Runs scripts/vo_soundcheck.py on every take and keeps the BEST passing one
     (word accuracy, no spoken tags, pitch-variance/expressiveness, duration,
     loudness). Writes the QC report for the Gmail draft.
  3. Force-aligns the winning take against the script to emit vo_lines.json,
     words.json and captions.json (whole-file alignment; the API has no word
     timestamps), so build_scenes.py + the caption overlay work unchanged.

Config (env, with sane defaults):
  DISPATCH_GEMINI_VOICE   default Sulafat
  DISPATCH_GEMINI_MODEL   default gemini-3.1-flash-tts-preview
  DISPATCH_GEMINI_FALLBACK default gemini-2.5-pro-preview-tts
  DISPATCH_GEMINI_SECOND_FALLBACK default gemini-2.5-flash-preview-tts
  VO_TAKES                default 3
Requires GEMINI_API_KEY (or GOOGLE_API_KEY). On macOS, a missing environment
variable falls back to the login Keychain entry used by the local Codex
automation without printing or persisting the secret.
"""
import os, sys, json, base64, urllib.request, urllib.error, ssl, time, re, difflib
import getpass, platform, subprocess, io, http.client
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import vo_soundcheck as sc
import vo_plan_sync
import paid_outputs  # no video model; every paid take is kept before the next paid call
from dispatch_captions import word_document

REPO = os.path.abspath(os.path.join(HERE, ".."))
OUT = os.path.join(REPO, "out", "dispatch")
AUD = os.path.join(OUT, "audio")
SR = 44100
VOICE = os.environ.get("DISPATCH_GEMINI_VOICE", "Sulafat")
MODEL = os.environ.get("DISPATCH_GEMINI_MODEL", "gemini-3.1-flash-tts-preview")
FALLBACK = os.environ.get("DISPATCH_GEMINI_FALLBACK", "gemini-2.5-pro-preview-tts")
SECOND_FALLBACK = os.environ.get("DISPATCH_GEMINI_SECOND_FALLBACK", "gemini-2.5-flash-preview-tts")
TAKES = int(os.environ.get("VO_TAKES", "3"))
CA = os.environ.get("SSL_CERT_FILE") or "/root/.ccr/ca-bundle.crt"
CTX = ssl.create_default_context(cafile=CA) if os.path.exists(CA) else ssl.create_default_context()


def _key():
    k = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
    if not k and platform.system() == "Darwin":
        account = os.environ.get("USER") or getpass.getuser()
        try:
            found = subprocess.run(
                [
                    "security",
                    "find-generic-password",
                    "-s",
                    "com.alaskaaihq.gemini",
                    "-a",
                    account,
                    "-w",
                ],
                check=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
                text=True,
                timeout=15,
            ).stdout.strip()
            if found:
                k = found
        except (FileNotFoundError, subprocess.SubprocessError):
            pass
    if not k:
        raise SystemExit(
            "No GEMINI_API_KEY / GOOGLE_API_KEY in env and no usable macOS "
            "Keychain entry for service com.alaskaaihq.gemini."
        )
    return k


def _sse_events(response):
    """Read framed SSE data, including multiline data and CR/LF line endings."""
    data, event = [], ""
    with io.TextIOWrapper(response, encoding="utf-8-sig", newline=None) as stream:
        for raw_line in stream:
            line = raw_line.rstrip("\n")
            if not line:
                if data or event == "error":
                    yield event, "\n".join(data)
                data, event = [], ""
                continue
            if line.startswith(":"):
                continue
            field, _, value = line.partition(":")
            if value.startswith(" "):
                value = value[1:]
            if field == "data":
                data.append(value)
            elif field == "event":
                event = value
        if data or event == "error":
            raise RuntimeError("Incomplete TTS stream event")


def _stream_pcm(response):
    """Accept only complete, successful 24kHz PCM from one candidate.

    Never expose payloads in errors, and never return early on STOP: an error or
    interrupted HTTP body after it must still invalidate the entire attempt.
    """
    audio = bytearray()
    finished, done = False, False
    for event, payload in _sse_events(response):
        if event == "error":
            raise RuntimeError("TTS stream returned an error event")
        if payload.strip() == "[DONE]":
            if not finished:
                raise RuntimeError("TTS stream ended without successful completion")
            done = True
            continue
        if done:
            raise RuntimeError("TTS stream continued after its end marker")
        try:
            chunk = json.loads(payload)
        except (ValueError, TypeError):
            raise RuntimeError("Invalid TTS stream JSON") from None
        if not isinstance(chunk, dict):
            raise RuntimeError("Invalid TTS stream response")
        if "error" in chunk:
            raise RuntimeError("TTS stream returned an encoded error")
        feedback = chunk.get("promptFeedback") or {}
        if not isinstance(feedback, dict) or feedback.get("blockReason"):
            raise RuntimeError("TTS stream prompt was blocked")
        candidates = chunk.get("candidates", [])
        if not isinstance(candidates, list):
            raise RuntimeError("Invalid TTS stream candidates")
        for candidate in candidates:
            if not isinstance(candidate, dict) or candidate.get("index", 0) != 0:
                raise RuntimeError("Unexpected TTS stream candidate")
            reason = candidate.get("finishReason")
            if reason not in (None, "", "FINISH_REASON_UNSPECIFIED", "STOP"):
                raise RuntimeError("TTS stream did not finish successfully")
            content = candidate.get("content") or {}
            if not isinstance(content, dict):
                raise RuntimeError("Invalid TTS stream content")
            parts = content.get("parts", [])
            if not isinstance(parts, list):
                raise RuntimeError("Invalid TTS stream parts")
            for part in parts:
                if not isinstance(part, dict):
                    continue
                inline = part.get("inlineData")
                if not isinstance(inline, dict):
                    continue
                mime = inline.get("mimeType", "")
                if not isinstance(mime, str) or not mime.lower().startswith("audio/"):
                    continue
                fields = [field.strip().lower() for field in mime.split(";")]
                params = dict(field.split("=", 1) for field in fields[1:] if "=" in field)
                if (fields[0] not in ("audio/l16", "audio/pcm")
                        or params.get("rate", "24000") != "24000"
                        or params.get("channels", "1") != "1"
                        or params.get("codec", "pcm") != "pcm"):
                    raise RuntimeError("Unsupported TTS stream audio format")
                if finished:
                    raise RuntimeError("TTS stream audio followed completion")
                try:
                    audio.extend(base64.b64decode(inline.get("data"), validate=True))
                except (ValueError, TypeError):
                    raise RuntimeError("Invalid TTS stream audio data") from None
            if reason == "STOP":
                finished = True
    # HTTPResponse.read1 can reach EOF with an unfulfilled Content-Length.
    remaining = getattr(response, "length", None)
    if remaining not in (None, 0):
        raise RuntimeError("Incomplete TTS HTTP response")
    if not finished or not audio or len(audio) % 2:
        raise RuntimeError("Incomplete TTS stream audio")
    return np.frombuffer(bytes(audio), dtype="<i2")


def _synth_once(prompt, model, voice):
    # Developer API streaming is documented for 3.1 TTS, not the 2.5 fallback.
    # https://ai.google.dev/gemini-api/docs/generate-content/speech-generation
    streaming = model == "gemini-3.1-flash-tts-preview"
    method = "streamGenerateContent?alt=sse" if streaming else "generateContent"
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:{method}"
    body = {"contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseModalities": ["AUDIO"],
                                 "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
    # Owner, December 8th, 2026: no video model, and nothing paid may sit unkept when the next
    # paid call goes out. Both raise before a request is sent.
    paid_outputs.refuse_request(url, body)
    paid_outputs.may_spend(model)
    headers = {"Content-Type": "application/json", "x-goog-api-key": _key()}
    if streaming:
        headers["Accept"] = "text/event-stream"
    req = urllib.request.Request(url, data=json.dumps(body).encode(), method="POST", headers=headers)
    with urllib.request.urlopen(req, timeout=180, context=CTX) as r:
        real = isinstance(r, http.client.HTTPResponse)   # a test's stubbed response never counts as paid
        if streaming:
            if r.status != 200 or r.headers.get("Content-Type", "").split(";", 1)[0].lower() != "text/event-stream":
                raise RuntimeError("Invalid TTS streaming HTTP response")
            pcm = _stream_pcm(r)
        else:
            resp = json.loads(r.read().decode())
            b64 = resp["candidates"][0]["content"]["parts"][0]["inlineData"]["data"]
            pcm = np.frombuffer(base64.b64decode(b64), dtype="<i2")  # int16 @ 24k
    if real:
        paid_outputs.paid(model)   # paid audio is in hand; the caller keeps it before anything else is spent
    return pcm


class CreditsExhausted(RuntimeError):
    """HTTP 402 (prepay credits gone) or 403 (key or billing refused) from Gemini TTS. Either is the
    account, on every model at once, so no retry or failover is sent: each would be another paid try."""


EDGE_FALLBACK_REASON = ("Gemini TTS unavailable: HTTP 402 (prepay credits depleted); "
                        "voiced with the edge-tts fallback")


def _edge_fallback(reason=EDGE_FALLBACK_REASON):
    """Voice the film with the routine's edge-tts fallback and finish it into the Gemini path's files.

    Machine pass 2026-12-08 (queue gemini-tts-402-fallback). On 12-08 every Gemini TTS model
    returned 402, the synth died after three models times four retries, and the run worked out
    the fallback by hand: scripts/dispatch_vo_edge.py for the take, then a new
    scripts/vo_edge_finish.py to align it and write words.json, captions.json, vo_lines.json and a
    vo_report.json with backend "edge-tts" and a soundcheck. A 402 is the account, not the model,
    so it is final on the first one, and the synth now runs those two steps itself. The email's
    voice credit reads vo_report.backend (dispatch_email.voice_credit), so the draft names the
    voice that actually spoke. VO_EDGE_FALLBACK=0 keeps the old stop."""
    if os.environ.get("VO_EDGE_FALLBACK", "1") == "0":
        raise SystemExit(f"vo_synth_gemini: {reason}. VO_EDGE_FALLBACK=0, so no fallback was run.")
    print(f"  !! {reason}. Running scripts/dispatch_vo_edge.py, then scripts/vo_edge_finish.py.")
    env = dict(os.environ, VO_FALLBACK_REASON=reason)
    subprocess.run([sys.executable, os.path.join(HERE, "dispatch_vo_edge.py")], check=True, env=env)
    done = subprocess.run([sys.executable, os.path.join(HERE, "vo_edge_finish.py")], env=env)
    if done.returncode not in (0, None):
        print("  !! the edge take failed its sound check; fix the plan or the script and re-run")
        return done.returncode
    import vo_envelope
    vo_envelope.main()
    return 0


def _keep_short(pcm, model):
    """A take too short to use was still paid for. Keep it before the retry spends again."""
    if not paid_outputs.unkept():
        return
    os.makedirs(AUD, exist_ok=True)
    path = os.path.join(AUD, f"vo_short_{int(time.time() * 1000)}.wav")
    _save_24k(pcm, path)
    paid_outputs.keep(path, "voice", model, note="too short to use")


def _synth_retry(prompt):
    """One good 24k int16 take, with retries across the supported TTS models. Three tries per
    model at most (owner, December 8th, 2026: retries are capped, never unbounded)."""
    models = list(dict.fromkeys((MODEL, FALLBACK, SECOND_FALLBACK)))
    for model in models:
        last_exception = None
        for d in (0, 4, 10):
            if d:
                time.sleep(d)
            try:
                pcm = _synth_once(prompt, model, VOICE)
                if len(pcm) > 24000 * 2:  # at least ~2s of audio
                    return pcm, model
                _keep_short(pcm, model)
            except (paid_outputs.Refused, paid_outputs.NotSaved):
                raise   # a refused model or an unkept paid output stops the synth, never a retry
            except urllib.error.HTTPError as e:
                # Never log exception text, URLs, response bodies or request headers.
                last_exception = (f"HTTP {e.code}" if type(e.code) is int
                                  and 100 <= e.code <= 599 else "HTTPError")
                if e.code in (429, 500, 503):
                    continue
                if e.code in (402, 403):
                    # payment required or key refused is the account, so no other model or retry can answer it
                    raise CreditsExhausted(f"HTTP {e.code}") from None
                raise
            except Exception as e:
                last_exception = type(e).__name__
                continue
        suffix = "; failing over" if model != models[-1] else ""
        diagnosis = f"; last exception: {last_exception}" if last_exception else ""
        print(f"  {model} exhausted{diagnosis}{suffix}")
    raise RuntimeError("Gemini TTS failed on every configured model after retries.")


def _save_24k(pcm_i16, path):
    from scipy.io import wavfile
    wavfile.write(path, 24000, pcm_i16)


def _to_44k_int16(pcm_i16):
    a = pcm_i16.astype(np.float32) / 32768.0
    from math import gcd
    from scipy.signal import resample_poly
    g = gcd(24000, SR)
    a = resample_poly(a, SR // g, 24000 // g)
    return (np.clip(a, -1, 1) * 32767).astype(np.int16)


# ------------------------------------------------------------------ alignment
def _align_wholefile(wav24, lines):
    """Whisper word-timestamps on the whole take -> per-line spans + word list +
    caption cues. Mirrors dispatch_captions but over one file.

    NO initial_prompt: passing the script's own opening words as a prompt (as an
    earlier version did) makes Whisper treat that text as already-spoken context
    and HALLUCINATE-SKIP the real audio matching it -- reproduced 2026-07-19: a
    prompt built from this script's first ~220 chars caused the model to skip the
    first ~14.6s of a real 45s take (word timestamps jumped straight to sentence
    5), collapsing every earlier line's start/end to the same instant and wrecking
    caption/scene sync. Confirmed fix: omit initial_prompt entirely (unnecessary
    here anyway -- alignment is driven by the KNOWN intended text via difflib
    below, not by transcription accuracy, so no domain-hint prompt is needed)."""
    from faster_whisper import WhisperModel
    m = WhisperModel("small", device="cpu", compute_type="int8")
    segs, _ = m.transcribe(wav24, word_timestamps=True, language="en", vad_filter=False)
    heard = []
    for s in segs:
        for w in (s.words or []):
            heard.append({"w": w.word.strip(), "s": float(w.start), "e": float(w.end)})
    # REJOIN A NUMBER WHISPER SPLIT AT ITS THOUSANDS COMMA (2026-12-29 panel round 2). Whisper
    # small wrote "$1,000," as "$1" (4.12 to 4.52 s) and ",000," (4.52 to 5.60 s). The normalizer
    # read the first as "1 dollars" and the second as a bare "000" that matched nothing, so the
    # spoken "thousand dollars," was pinned to the 0.2 s of "$1" and the real 1.1 s of speech
    # after it read as a silent gap (two judges then measured the voice there as a music swell).
    # A token that opens with a comma and digits continues the number before it.
    merged = []
    for x in heard:
        if merged and re.match(r"^,\d", x["w"]) and re.search(r"\d$", merged[-1]["w"]):
            merged[-1] = {"w": merged[-1]["w"] + x["w"], "s": merged[-1]["s"], "e": x["e"]}
        else:
            merged.append(x)
    heard = merged
    intended = []            # (line_idx, token)
    for i, ln in enumerate(lines):
        for tok in ln.split():
            intended.append((i, tok))
    # EXPAND every token to its FULL normalized word list (not just the first),
    # keeping an "owner" back-reference to the ORIGINAL token index. A single
    # token often canonicalizes to several words (num2words: "24"->"twenty four";
    # this run's $/% expansion: "$50"->"fifty dollars"; a hyphen split by the
    # regex: "non-attainment"->"non attainment") on BOTH sides independently, so
    # collapsing to word[0] (an earlier version of this function) silently drops
    # every word after the first -- reproduced 2026-07-19: it desynced `inn` and
    # `hn` by a growing offset (each multi-word token ate one array slot instead
    # of several), which cascaded into reversed/absurd time ranges (a total that
    # read 434s for a 51s take). Expanding both sides fully keeps `inn`/`hn` in
    # true 1:1 correspondence with what the matcher is actually comparing.
    inn, inn_owner = [], []
    for k, (_, t) in enumerate(intended):
        for w in sc._norm_words(t):
            inn.append(w); inn_owner.append(k)
    hn, hn_owner = [], []
    for j, x in enumerate(heard):
        for w in sc._norm_words(x["w"]):
            hn.append(w); hn_owner.append(j)
    sm = difflib.SequenceMatcher(a=inn, b=hn, autojunk=False)
    span = [None] * len(intended)   # [k] -> [start, end], accumulated across all its expanded words

    def _extend(k, s, e):
        if span[k] is None:
            span[k] = [s, e]
        else:
            span[k][0] = min(span[k][0], s); span[k][1] = max(span[k][1], e)

    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for off in range(i2 - i1):
                k = inn_owner[i1 + off]
                hs, he = heard[hn_owner[j1 + off]]["s"], heard[hn_owner[j1 + off]]["e"]
                _extend(k, hs, he)
        elif tag in ("replace", "delete"):
            hs = heard[hn_owner[j1]]["s"] if j1 < len(hn_owner) else (heard[-1]["e"] if heard else 0.0)
            he = heard[hn_owner[j2 - 1]]["e"] if 0 < j2 <= len(hn_owner) and j2 > j1 else hs
            ks = sorted(set(inn_owner[i1:i2])) or ([inn_owner[i1]] if i1 < len(inn_owner) else [])
            n = max(1, len(ks))
            for idx, k in enumerate(ks):
                _extend(k, hs + (he - hs) * idx / n, hs + (he - hs) * (idx + 1) / n)
    timed = [None if s is None else (s[0], s[1]) for s in span]
    # guard against any inverted/degenerate window (start > end) slipping through
    timed = [None if t is None else (t[0], max(t[0], t[1])) for t in timed]
    for k in range(len(timed)):
        if timed[k] is None:
            prev = next((timed[j] for j in range(k - 1, -1, -1) if timed[j]), None)
            nxt = next((timed[j] for j in range(k + 1, len(timed)) if timed[j]), None)
            timed[k] = (prev[1], nxt[0]) if prev and nxt else (prev or nxt or (0.0, 0.25))
    # enforce monotonic non-decreasing starts across the whole take (belt-and-
    # suspenders: expansion/accumulation above should already guarantee this, but
    # a forced-alignment output feeding captions/scene-cuts must never regress)
    for k in range(1, len(timed)):
        if timed[k][0] < timed[k - 1][0]:
            timed[k] = (timed[k - 1][0], max(timed[k - 1][0], timed[k][1]))
    words = [{"w": tok, "s": round(timed[n][0], 3), "e": round(max(timed[n][0] + 0.04, timed[n][1]), 3),
              "seg": li} for n, (li, tok) in enumerate(intended)]
    # per-line spans
    line_spans = []
    for i, ln in enumerate(lines):
        ws = [w for w in words if w["seg"] == i]
        if ws:
            line_spans.append({"idx": i, "text": ln, "start": ws[0]["s"], "end": ws[-1]["e"]})
    total = max(w["e"] for w in words)
    # caption cues (sentence/length break, anti-orphan)
    cues, cur = [], []
    for w in words:
        cur.append(w)
        j = " ".join(x["w"] for x in cur)
        if re.search(r"[.!?]$", w["w"]) or len(j) >= 30 or len(cur) >= 6 or cur[0]["seg"] != w["seg"]:
            cues.append({"text": " ".join(x["w"] for x in cur), "start": cur[0]["s"],
                         "end": cur[-1]["e"], "seg": cur[0]["seg"]}); cur = []
    if cur:
        cues.append({"text": " ".join(x["w"] for x in cur), "start": cur[0]["s"],
                     "end": cur[-1]["e"], "seg": cur[0]["seg"]})
    # enforce monotonic, non-overlapping, min-dwell cue timing for readable display
    MIN_CUE, GAP = 0.7, 0.03
    for i in range(len(cues)):
        nxt = cues[i + 1]["start"] if i + 1 < len(cues) else cues[i]["end"] + MIN_CUE + 1
        if i > 0:
            cues[i]["start"] = max(cues[i]["start"], cues[i - 1]["end"] + GAP)
        cues[i]["start"] = min(cues[i]["start"], max(0.0, nxt - 0.2))
        cues[i]["end"] = min(max(cues[i]["end"], cues[i]["start"] + MIN_CUE), max(cues[i]["start"] + 0.2, nxt - GAP))
    return words, line_spans, total, cues


def _strip_tags(s):
    """Remove [inline tags] — they're for the TTS prompt, never for captions/display."""
    return re.sub(r"\s+", " ", re.sub(r"\[[^\]]*\]", "", s)).strip()


def _reconcile_plan_with_script(lines):
    """RECONCILE the plan against the script (added 2026-07-26 after this script silently
    narrated a stale draft; converted from a hard gate to a repair 2026-08-05).

    This script reads ONLY vo_direction.json. That file is written by the
    vo-director agent, so it is a SNAPSHOT of whatever the script said at the
    moment the agent ran. If the script is then revised (a creative gate demands
    a rewrite, a line is added, a clause is reordered), the plan silently goes
    stale UNDER the script and the run synthesizes, mixes, captions and ships the
    OLD narration. Nothing downstream can detect it: the audio is clean, the
    soundcheck passes, the alignment is monotonic, and the words are simply wrong.

    That is exactly what happened on 2026-07-26. Gate 0B required three new lines
    (the fair defense actually spoken, a 3,500-versus-3,048 split, and an explicit
    no-algorithm statement) plus one clause reorder. The plan predated all of it,
    so the first synth produced a 12 line read of a 14 line script and dropped the
    fairness line entirely. Caught only because the QC transcript was read by eye.

    Same failure CLASS as the 2026-07-19 stale-scratch incident, and it gets the
    same treatment: a code guard the pipeline runs, not a doctrine reminder. The
    run fails loudly here instead of shipping the wrong words.
    """
    sp = os.path.join(OUT, "vo_script.txt")
    if not os.path.exists(sp):
        return None, []   # nothing to compare against; the plan is the only source of truth
    want = [l.strip() for l in open(sp).read().strip().split("\n") if l.strip()]
    got = [l.strip() for l in lines]
    if want == got:
        return None, []
    msg = [
        "VO PLAN IS STALE. vo_direction.json does not match vo_script.txt.",
        f"  script lines: {len(want)}    plan lines: {len(got)}",
    ]
    for i in range(max(len(want), len(got))):
        w = want[i] if i < len(want) else "<missing from plan>"
        g = got[i] if i < len(got) else "<missing from plan>"
        if w != g:
            msg.append(f"  line {i}:\n    script: {w}\n    plan:   {g}")
    msg.append("REPAIRING: the SCRIPT is the source of truth (it is the locked copy the "
               "fact-check and the caption both key off), so the plan is rebuilt from it. "
               "Per-line direction is preserved for every line whose spoken text is "
               "unchanged; changed or new lines carry no inline tags, which is the safe "
               "default because an unvetted tag risks being read aloud.")
    return want, msg


def _num_words(n):
    """120 -> 'one hundred and twenty', for a pace line the model reads as prose."""
    try:
        from num2words import num2words
        return num2words(int(n))
    except Exception:
        return str(int(n))


BRISK_WPM = 170   # the short format's read rate (2026-12-10); vo_length_estimate.py reads it


def _pace_line(target, lo=None):
    """THE REQUIRED PACE PARAGRAPH, built around the CURRENT target from config.

    docs/craft/VO_DIRECTION.md step 7 makes this required text, because it is the
    format's only reliable length control: the same 288-word script runs 105 seconds
    with a generic "BRISK and energetic" line and 120 with one that names the runtime.
    Generating it from config/state.yaml means the next format change moves it too,
    instead of leaving a sentence that names the old length.

    NEVER PADDED, AND IT NAMES THE AIM (machine pass 2026-11-21, queue pace-line-pads). The
    owner's 2026-11-19 review asked for 112 to 120 s with routine pauses of about 0.2 to 0.4 s,
    and the old clause "take a real breath at every period" fought it: on 11-21 it read 290
    words at 124.8 s with 25.8 percent of runtime in gaps of 0.35 s or more, a BRISK line
    overshot to about 103 s, and this wording (the run's third synth, "the two marked short
    pauses" generalized to "the marked short pauses") landed 118.7 s at 22.7 percent. The
    unit still names the format (TWO MINUTE PIECE, so _pace_names_runtime holds); the seconds
    name the aim, halfway from the band floor to the target, rounded to 5 (115 for 112 and 120).
    Below sixty seconds the unit is SHORT PIECE, UNDER ONE MINUTE and the seconds name the target.
    """
    mins = target / 60.0
    if target < 60:
        # THE UNDER-A-MINUTE FORMAT (owner, 2026-12-03). The unit names the ceiling the owner
        # set, UNDER ONE MINUTE, never "one minute", which invites a read that runs to sixty;
        # the seconds name the target itself. The halfway aim below exists to stop a two-minute
        # read padding out to the band top; at this length the band is eight seconds wide and
        # the words band, not the aim, is what holds it, so naming the target is the honest steer.
        # BRISK, ABOUT 170 WORDS A MINUTE (owner, 2026-12-10, through the dispatch audit). The
        # MEASURED line read 86 to 94 words over 40 to 45 s, about 115 to 135 wpm, and motion was the
        # panel's lowest axis on 33 of 42 cards: a slow read leaves the picture holding. The fix adds
        # words, not seconds: config/state.yaml's words band moved up so the film keeps its length.
        # The 2026-08-05 probe read 288 words in 105 s (165 wpm) under a BRISK line, the only
        # measured brisk rate on file. MEASURED 2026-12-11: Sulafat reads this line at about 140 to
        # 146 wpm, not 170, so vo_length_estimate.py scales to the takes from the second one on and
        # the words band is derived from the read, not from BRISK_WPM.
        unit = "SHORT PIECE, UNDER ONE MINUTE"
        return (f"Pace: BRISK and clear, about {_num_words(BRISK_WPM)} words a minute, never rushed "
                f"or clipped. THIS IS A {unit}, about {_num_words(round(target))} seconds, and the "
                f"words fill it at that pace, so keep it moving with a short natural breath at each "
                f"period and no long pauses. Save real rests for the marked short pauses. Land every "
                f"number cleanly. Vary the tone line to line so no two sentences sound the same.")
    else:
        unit = (f"{_num_words(round(mins)).upper()} MINUTE PIECE" if abs(mins - round(mins)) < 0.05
                else f"{_num_words(round(target)).upper()} SECOND PIECE")
        aim = target if lo is None else 5 * round((lo + target) / 2 / 5)
    return (f"Pace: MEASURED and unhurried, never padded. THIS IS A {unit}, about "
            f"{_num_words(round(aim))} seconds, and the read must fill it, so let every sentence "
            f"land and take an easy breath at each period, a natural beat rather than a long "
            f"pause. Save real rests for the marked short pauses. Do not rush the numbers. Vary "
            f"the tone line to line so no two sentences sound the same.")


def _pace_names_runtime(head, target):
    """Does the Pace line actually NAME the target runtime, or is it generic?"""
    m = re.search(r"^Pace:.*$", head, re.M)
    if not m:
        return False
    line = m.group(0).lower().replace("-", " ")
    mins = target / 60.0
    ok = {str(int(target)), _num_words(round(target)).lower().replace("-", " ")}
    if target < 60:
        ok.add("under one minute")
    if abs(mins - round(mins)) < 0.05:
        ok |= {f"{_num_words(round(mins))} minute".lower(), f"{int(round(mins))} minute"}
    return any(tok in line for tok in ok)


def repair_prompt(prompt, plan):
    """REPAIR a damaged or generic prompt IN PLACE. Never stops the run.

    THE ONE OUTCOME LAW (scripts/no_exit.py): the only terminal state is a delivered
    video. An earlier version of this raised SystemExit on a damaged prompt, which put a
    brand new stop in the delivery path -- exactly the kind of thing that law exists to
    prevent. A damaged prompt is not a reason to have no video; it is a reason to rebuild
    the prompt, which is mechanical, because every part of it is recoverable from the plan
    plus the canonical template.

    WHAT IT GUARDS, and why each clause is a defect somebody already shipped:

      the `Transcript:` delimiter   Without it the model reads the director's notes aloud.
                                    On 2026-08-05 a hand-patch cut assembled_prompt at the
                                    FIRST occurrence of the substring `Transcript:`, which
                                    appears inside the preamble's own sentence, deleting
                                    the audio profile, the notes, the style and pace lines
                                    and the delimiter. The film shipped narrated with no
                                    direction at all and nothing noticed, because an
                                    undirected read is still fluent audio.
      the Pace line NAMING the      A generic pace line is worth ~15 percent of runtime.
      runtime                       At 288 words that is a 105-second film in a 112-130
                                    band, and it happens on three takes out of three, so
                                    it is the DEFAULT failure rather than an unlucky one.
                                    Catching it here fixes it before any TTS is spent.
      the transcript matching       Nothing downstream reads `lines`; the synth sends
      the plan                      `assembled_prompt` and only that. A plan whose lines
                                    are perfect and whose prompt is stale narrates the
                                    wrong thing at the right length.

    Returns (prompt, notes). notes is a list of human-readable repairs made, which the
    caller prints and records in vo_report.json so a silent rescue is still visible.
    """
    lo, hi, target = sc._target_band()
    target = target or 120.0
    plan_lines = plan.get("lines") or []
    notes = []
    delim = "\n" + "Transcript:" + "\n"
    head, body = (prompt.split(delim, 1) if delim in prompt else (None, None))

    if head is None:
        notes.append("NO 'Transcript:' delimiter on its own line: the whole notes block was "
                     "missing or the prompt had been split on the bare substring (which also "
                     "occurs inside the preamble sentence). Rebuilt from the plan.")
    else:
        if "Pace:" not in head:
            notes.append("no Pace line in the director's notes")
        elif not _pace_names_runtime(head, target):
            notes.append(f"the Pace line did not name the target runtime, which is the format's "
                         f"only reliable length control; replaced with the required "
                         f"{target:.0f}s paragraph")
        elif target < 60 and "words a minute" not in head:
            notes.append(f"the Pace line is not the brisk short-format line (about {BRISK_WPM} words "
                         f"a minute, 2026-12-10); replaced with the required paragraph")
        if "Style:" not in head:
            notes.append("no Style line")
        if "AUDIO PROFILE" not in head:
            notes.append("no '# AUDIO PROFILE:' block")
        tok = lambda x: re.findall(r"[a-z0-9]+", _strip_tags(x).lower())
        got, want = tok(body), tok(" ".join(l["text"] for l in plan_lines))
        if len(got) < 0.95 * len(want):
            notes.append(f"the prompt's transcript was shorter than the plan ({len(got)} words vs "
                         f"{len(want)}); the synth sends the PROMPT, so content was going missing")
        elif difflib.SequenceMatcher(a=want, b=got, autojunk=False).ratio() < 0.90:
            notes.append("the prompt's transcript did not match the plan's lines")

    if not notes:
        return prompt, []

    # Rebuild. Salvage whatever of the head is still good; force the Pace paragraph.
    def _salvage(pat, fallback):
        m = re.search(pat, head or "", re.M)
        return m.group(0).strip() if m else fallback
    profile = _salvage(r"^# AUDIO PROFILE:.*$",
                       "# AUDIO PROFILE: the house narrator: warm, grounded, quietly witty. "
                       "Neutral American accent, light and natural, not announcer-y.")
    style = _salvage(r"^Style:.*$", None) or (
        (plan.get("style_prompt") or "").split("\n")[0].strip()
        or "Style: warm, grounded and conversational; let the facts carry the weight.")
    if not style.startswith("Style:"):
        style = "Style: " + style.lstrip()
    emphasis = _salvage(r"^Emphasis:.*$",
                        "Emphasis: lean on the key word in each line; let numbers land.")
    rebuilt = "\n".join([
        'Read ONLY the transcript below aloud as speech. The lines above "Transcript:" '
        "are direction; never speak them.",
        profile,
        "### DIRECTOR'S NOTES",
        style,
        _pace_line(target, lo),
        emphasis,
        "Transcript:",
        *[l["text"] for l in plan_lines],
    ])
    return rebuilt, notes


GAP_MIN_S = 0.35      # the owner's 2026-11-19 measure: runtime spent in gaps of at least 0.35 s
GAP_SHARE_AIM = 0.15  # ... aimed at no more than 15 percent of runtime


def gap_share(words, total, min_gap=GAP_MIN_S, aim=GAP_SHARE_AIM):
    """The vo_report.json `gap_share` row (machine pass 2026-11-21, queue pace-line-pads).

    The owner's 2026-11-19 review set the pacing measure: no more than 15 percent of runtime in
    gaps of 0.35 s or more. The 11-21 run measured it by hand on each of three synths (25.8, then
    22.7 percent), because nothing wrote it down. It is the same gap rule audio_report.py uses,
    from the aligned words. Report only: it never blocks a take, it says how padded the read is.
    """
    gaps = [round(float(b["s"]) - float(a["e"]), 3) for a, b in zip(words, words[1:])
            if float(b["s"]) - float(a["e"]) >= min_gap]
    secs = round(sum(gaps), 2)
    share = round(secs / total, 4) if total else 0.0
    return {"min_gap_s": min_gap, "gaps": len(gaps), "seconds": secs, "runtime_s": round(total, 2),
            "share": share, "aim": aim, "over_aim": share > aim,
            "longest_s": max(gaps) if gaps else 0.0}


def _require_checked_transcript(lines, prompt):
    """The words sent to Gemini must be the same JSON script the claim gate read."""
    with open(os.path.join(OUT, "vo_script.json")) as stream:
        checked = [_strip_tags(line["text"]) for line in json.load(stream)["lines"]]
    delimiter = "\nTranscript:\n"
    body = prompt.split(delimiter, 1)[1] if delimiter in prompt else ""
    transmitted = [_strip_tags(line) for line in body.splitlines() if _strip_tags(line)]
    if lines != checked or transmitted != checked:
        raise SystemExit(
            "VO CLAIM PRECHECK: the final spoken transcript differs from verified vo_script.json. "
            "Reconcile vo_script.txt and vo_direction.json with that script before synthesis. "
            "No Gemini call was made.")


def _decode_preflight():
    """DECODE A WAV THROUGH FASTER-WHISPER BEFORE A TAKE IS PAID FOR (machine pass 2026-12-05; queue
    pyav-19-breaks-faster-whisper). 12-05 paid for three takes and then died in the soundcheck with
    "TypeError: open() got an unexpected keyword argument 'metadata_errors'": PyAV 19 dropped the
    argument faster-whisper 1.2.1's decode_audio passes to av.open. setup_env.sh pins av below 19, but
    an environment that skipped it or upgraded after it still reaches the paid step. This decodes a
    quarter second of silence the same way the soundcheck and the aligner do, and stops with the
    remedy when that path is broken, before any key is read."""
    import tempfile
    import wave
    fd, path = tempfile.mkstemp(suffix=".wav", prefix="vo_preflight_")
    os.close(fd)
    try:
        with wave.open(path, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(16000)
            w.writeframes(b"\x00\x00" * 4000)
        try:
            from faster_whisper.audio import decode_audio
            got = decode_audio(path, sampling_rate=16000)
        except Exception as e:  # noqa: BLE001 -- any failure here is a broken soundcheck path
            try:
                import av
                avv = av.__version__
            except Exception:
                avv = "missing"
            raise SystemExit(
                f"vo_synth_gemini: faster-whisper can't decode a wav ({type(e).__name__}: {e}; PyAV {avv}). "
                "The soundcheck and the aligner would crash AFTER the takes are paid for. Run "
                "`bash scripts/setup_env.sh` (it pins av>=13,<19 and installs faster_whisper), then rerun. "
                "No Gemini call was made.")
        if len(got) < 3000:
            raise SystemExit(f"vo_synth_gemini: faster-whisper decoded {len(got)} samples of a 4000-sample wav; "
                             "run `bash scripts/setup_env.sh` and rerun. No Gemini call was made.")
    finally:
        os.unlink(path)


def main():
    # --help and --dry-run (machine pass 2026-11-12, queue item vo-synth-has-no-help): on 11-04
    # `vo_synth_gemini.py --help` ran a real synth and had to be killed. Any unknown flag now stops
    # here too, before a key is read or a take is spent.
    args = sys.argv[1:]
    if any(a in ("-h", "--help") for a in args):
        print(__doc__)
        print("Flags:\n  --help, -h   this text; nothing runs\n"
              "  --dry-run    the prechecks and prompt repairs only; prints the prompt Gemini would be "
              "sent and exits, no key read, no TTS call")
        return 0
    unknown = [a for a in args if a != "--dry-run"]
    if unknown:
        raise SystemExit(f"vo_synth_gemini: unknown argument(s) {unknown}; see --help. No Gemini call was made.")
    dry = "--dry-run" in args
    # Always run before credentials, takes, retries or any Gemini API spend. Old
    # vo_lines.json is irrelevant before this script has produced the new voice.
    subprocess.run([sys.executable, os.path.join(HERE, "vo_claims_check.py"),
                    "--before-synth"], check=True)
    # GATE 0F (machine pass 2026-11-09): the editor reads the script against claims.json BEFORE a
    # TTS call is spent. 11-09's five wording fixes arrived after the synth and cost a re-synth.
    # editor_vo_check exits 1 with the remedy when the stamped verdict is missing, ship false, or
    # older than the current vo_script.txt or claims.json.
    subprocess.run([sys.executable, os.path.join(HERE, "editor_vo_check.py")], check=True)
    os.makedirs(AUD, exist_ok=True)
    with open(os.path.join(OUT, "vo_direction.json")) as stream:
        plan = json.load(stream)
    prompt = plan["assembled_prompt"]
    lines = [_strip_tags(l["text"]) for l in plan["lines"]]  # SPOKEN words only (no tags)
    # THE SCRIPT WINS, AND A MISMATCH IS REPAIRED RATHER THAN FATAL (THE ONE OUTCOME LAW).
    # A stale plan used to stop the run. But vo_script.txt is the locked copy that the
    # fact-check and the caption both key off, so reconciling is mechanical: take the
    # script's lines, and carry each line's direction across wherever the spoken text is
    # unchanged. Only genuinely new or edited lines lose their per-line notes.
    _want, _fixes = _reconcile_plan_with_script(lines)
    if _want is not None:
        # scripts/vo_plan_sync.py (machine pass 2026-11-12): an edited line keeps its direction
        # and each inline tag whose word survived the edit; it used to lose every tag.
        plan["lines"], _sync_notes = vo_plan_sync.sync_lines(plan["lines"], _want)
        _fixes = list(_fixes) + _sync_notes
        lines = [_strip_tags(l["text"]) for l in plan["lines"]]
    # THE PROMPT'S TRANSCRIPT FOLLOWS THE PLAN LINES (machine pass 2026-11-12, vo-plan-text-drift).
    # 11-12 refused three synths at the precheck below because the script edit had reached lines[]
    # but not assembled_prompt, which is what the model is sent. The rewrite is mechanical and keeps
    # the director's notes and any tag on a line whose words did not change.
    prompt, _pnote = vo_plan_sync.sync_prompt(prompt, plan["lines"])
    if _pnote:
        _fixes = list(_fixes) + [_pnote]
    # PRONUNCIATION BELONGS IN THE NOTES, NEVER IN THE TRANSCRIPT (added 2026-08-07).
    # docs/craft/VO_DIRECTION.md asks the director to respell tricky proper nouns
    # phonetically. Until today that respelling was written INTO the transcript, where
    # _reconcile_plan_with_script correctly saw it as a divergence from the locked script
    # and reverted it, so the instruction could never once take effect. It also could not
    # be allowed to take effect there: the transcript must stay byte-identical to
    # vo_script.txt or the WER gate compares the ASR against the wrong words and the
    # captions burn text the voice did not say. So a respelling is now DATA in
    # plan["pronunciations"], injected as a direction line ABOVE the Transcript: delimiter,
    # where the model reads it as instruction and never speaks it.
    _pron = plan.get("pronunciations") or {}
    if _pron:
        _pl = "Pronunciation: " + "; ".join(f'say "{k}" as {v}' for k, v in _pron.items())
        _d = "\nTranscript:\n"
        if _d in prompt:
            prompt = prompt.replace(_d, "\n" + _pl + _d, 1)
            _fixes = list(_fixes) + [f"pronunciation guide injected into the notes ({len(_pron)} entries)"]
    prompt, _pfixes = repair_prompt(prompt, plan)
    _fixes = list(_fixes) + list(_pfixes)
    for _f in _fixes:
        print(f"  !! PROMPT REPAIRED: {_f}")
    _require_checked_transcript(lines, prompt)
    _decode_preflight()
    if dry:
        print(prompt)
        print(f"vo_synth_gemini --dry-run: {len(lines)} lines pass the precheck; no Gemini call was made.")
        return 0
    spoken = " ".join(lines)
    tags = sorted({t for l in plan["lines"] for t in l.get("tags", [])})

    # REUSE (2026-07-23): a crashed run after synth (e.g. the librosa gap that killed the
    # soundcheck) should not re-spend TTS calls re-rendering identical takes. With
    # VO_REUSE_TAKES=1, reuse any vo_take_{n}.wav already on disk from THIS run instead of
    # re-synthesizing it. Opt-in only, so default behavior is unchanged; reuse is safe here
    # because run_guard already stamps the run and the takes are this run's own output.
    REUSE = os.environ.get("VO_REUSE_TAKES", "") == "1"
    takes = []
    for n in range(TAKES):
        p = os.path.join(AUD, f"vo_take_{n}.wav")
        if REUSE and os.path.exists(p):
            takes.append((p, MODEL))
            print(f"take {n}: reused {os.path.getsize(p)} bytes (VO_REUSE_TAKES=1)")
            continue
        try:
            pcm, used = _synth_retry(prompt)
        except CreditsExhausted as exc:
            if takes:
                # takes already paid for stay usable; a 402 mid-run only ends the synth
                print(f"  !! {exc} after {len(takes)} take(s); picking among those")
                break
            if "402" in str(exc):
                return _edge_fallback()
            return _edge_fallback(f"Gemini TTS unavailable: {exc} (key or billing refused); "
                                  "voiced with the edge-tts fallback")
        _save_24k(pcm, p)
        # Owner, December 8th, 2026: "Don't you ever burn money and receive no output." The paid take
        # is on the paid-assets branch before the next take is paid for.
        paid_outputs.keep(p, "voice", used)
        takes.append((p, used))
        print(f"take {n}: {len(pcm)/24000:.1f}s ({used})")

    # The pronunciation map is the WER alias list: a word said as directed is not an error.
    # Plus the `heard` map (2026-10-29): how Whisper writes a directed name, kept apart so the
    # voice's direction is never rewritten to suit the scorer.
    _aliases = sc.direction_aliases(plan)
    best_i, reports = sc.pick_best([p for p, _ in takes], spoken, tags, aliases=_aliases)

    # ---- RUNTIME: RE-ROLL, THEN RETAIN A WORKING TAKE. ----------------------------
    # Soundcheck's broad duration window does not grant format approval. If the extra
    # round still misses the format band, retain the natural take for rough-cut work
    # while direction or the locked script is repaired and re-synthesized. Work can
    # continue, but delivery requires a take that passes the runtime checks.
    # vo_report.json carries an internal repair diagnostic, not permission to ship or
    # an audience-facing disclosure. Never time-stretch narration to hide a runtime miss.
    lo, hi, target = sc._target_band()
    runtime_note = None
    if lo is not None:
        for extra in range(1):                       # one re-roll, then retain for work
            secs = reports[best_i]["checks"]["duration"]["seconds"]
            if lo <= secs <= hi:
                break
            n_words = len(spoken.split())
            rate = n_words / secs * 60 if secs else 0
            want = int(round(target * rate / 60))
            print(f"  !! RUNTIME {secs:.1f}s outside the {lo:.0f}-{hi:.0f}s band "
                  f"({rate:.1f} wpm over {n_words} words; {target:.0f}s wants about {want}). "
                  f"Re-rolling {TAKES} more take(s) on the repaired prompt.")
            for n in range(TAKES):
                q = os.path.join(AUD, f"vo_take_r{extra}{n}.wav")
                if REUSE and os.path.exists(q):
                    takes.append((q, MODEL))
                    print(f"re-roll take {n}: reused {os.path.getsize(q)} bytes (VO_REUSE_TAKES=1)")
                    continue
                try:
                    pcm, used = _synth_retry(prompt)
                except CreditsExhausted as exc:
                    print(f"  !! {exc} during the re-roll; keeping the takes already made")
                    break
                _save_24k(pcm, q)
                paid_outputs.keep(q, "voice", used)
                takes.append((q, used))
                print(f"re-roll take {n}: {len(pcm)/24000:.1f}s ({used})")
            best_i, reports = sc.pick_best([p for p, _ in takes], spoken, tags, aliases=_aliases)
        secs = reports[best_i]["checks"]["duration"]["seconds"]
        # Keep the original performance. The Dispatch routine forbids time-stretching
        # narration; a runtime miss must be corrected in direction or the locked script
        # and re-synthesized before delivery; the retained take can support rough cuts.
        if not (lo <= secs <= hi):
            n_words = len(spoken.split())
            rate = n_words / secs * 60 if secs else 0
            runtime_note = (
                f"RUNTIME {secs:.1f}s is outside the {lo:.0f}-{hi:.0f}s band (target {target:.0f}s) "
                f"after a re-roll. The selected take reads at {rate:.1f} wpm over {n_words} words. "
                f"RETAINED FOR ROUGH-CUT WORK, NOT DELIVERY-APPROVED. Continue production work, "
                f"repair direction or the locked script within the current format constraints, "
                f"and re-synthesize. Delivery requires passing runtime checks; do not time-stretch "
                f"or deliver an out-of-band take.")
            print(f"  !! {runtime_note}")
        else:
            print(f"  runtime {secs:.1f}s is inside the {lo:.0f}-{hi:.0f}s band")

    best_wav, best_model = takes[best_i]
    print(f"BEST take {best_i} ({best_model}): {reports[best_i]['diagnosis']}  score={reports[best_i]['score']}")

    # write the selected VO at 44.1k for continued work; runtime approval is separate
    from scipy.io import wavfile
    _, pcm24 = wavfile.read(best_wav)
    wavfile.write(os.path.join(AUD, "vo.wav"), SR, _to_44k_int16(pcm24))

    # align the winning take -> timings for scenes + captions.
    # ALIGN THE 44.1k vo.wav, NOT the 24k take (2026-07-24 fix): faster-whisper on the raw
    # 24k take intermittently mis-timestamps a whole run of opening (or trailing) words,
    # collapsing several consecutive lines to a single instant and wrecking scene/caption
    # sync (reproduced this run: lines 0-3 all pinned to 20.16s though speech starts at 0.0).
    # Re-aligning the SAME content resampled to 44.1k yields a clean monotonic 0..total
    # alignment every time. The word text is identical; only the timestamps differ, so this
    # is purely a timing-stability fix.
    words, line_spans, total, cues = _align_wholefile(os.path.join(AUD, "vo.wav"), lines)
    json.dump(word_document(words, total),
              open(os.path.join(AUD, "words.json"), "w"), indent=2)
    json.dump({"total": round(total, 3), "voice": VOICE, "model": best_model, "lines": line_spans},
              open(os.path.join(OUT, "vo_lines.json"), "w"), indent=2)
    json.dump(cues, open(os.path.join(OUT, "captions.json"), "w"), indent=2)
    gaps_row = gap_share(words, total)
    print(f"  gap share {100 * gaps_row['share']:.1f} percent of {total:.1f}s in {gaps_row['gaps']} gaps of "
          f"{GAP_MIN_S}s or more (aim {100 * GAP_SHARE_AIM:.0f} percent"
          + ("; OVER: tighten the script and anchors, never speed the read)" if gaps_row["over_aim"] else ")"))
    json.dump({"backend": "gemini-tts", "model": best_model, "voice": VOICE, "take": best_i,
               "takes": TAKES, "soundcheck": reports[best_i],
               "prompt_repairs": _fixes, "runtime_warning": runtime_note,
               "gap_share": gaps_row,
               "all_reports": [{"pass": r["pass"], "score": r["score"], "diagnosis": r["diagnosis"]} for r in reports],
               "watermark": "SynthID (Google) embedded in all Gemini TTS audio",
               "license": "Google Gemini API preset voice (per-use billing)"},
              open(os.path.join(OUT, "vo_report.json"), "w"), indent=2)
    print(f"wrote vo.wav ({total:.1f}s), vo_lines.json ({len(line_spans)} lines), captions.json ({len(cues)} cues), vo_report.json")

    # acting data (mouth envelope + emphasis accents) always tracks the selected take
    import vo_envelope
    vo_envelope.main()


if __name__ == "__main__":
    sys.exit(main())
