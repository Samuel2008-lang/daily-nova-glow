# Daily Nova Voice Transcription Architecture

Status: proposed architecture for owner review; no transcription engine/provider has been selected or integrated.

## Product principles

- Daily Nova remains offline-first and zero-cost by default.
- Microphone capture begins only after the user explicitly taps the microphone control.
- Never send audio to an online provider without a clear, prior user choice and disclosure.
- Preserve the speaker's meaning and wording. Transcription cleanup may correct punctuation, spacing, capitalization, and explicitly learned phrase spellings; it must not paraphrase, summarize, rewrite, or silently change meaning.
- Personal correction data remains on-device and is included in full backup/restore and Clear All Data handling.

## Multiple recognition engines

Treat transcription engines as interchangeable adapters behind one stable interface. Candidate engines should be benchmarked separately before selection.

### Offline candidates

1. **whisper.cpp WebAssembly** — multilingual Whisper inference in the browser; audio can remain local. The upstream WASM example reports that tiny/base are around 2–3x real-time on a modern CPU and that models up to small are practical in that example. Model downloads and memory/performance costs must be considered.
2. **sherpa-onnx** — local streaming and non-streaming ASR with WebAssembly, Android, iOS, Windows, macOS and Linux support. Candidate models must be evaluated individually for English/Nigerian-accent performance, model size, latency and licence.
3. **Browser/device on-device Web Speech recognition** — use only when the browser exposes on-device recognition and the requested dictation-quality language pack is available. Browser support is limited and varies.

### Online candidates

1. **Browser Web Speech recognition** — no Daily Nova API key or direct per-minute API account, but it is browser-controlled, availability varies, and some implementations send audio to a remote speech service. It is not a guaranteed provider-independent or permanently unlimited service.
2. **Hosted speech providers** — keep provider adapters possible, but do not integrate or enable one by default. Free credits/trials are not the same as permanently free service. Any provider requires privacy, Nigerian-English quality, price, terms, reliability and age/account requirements review before selection.

## Selection and fallback behaviour

- Offer clear modes: Offline (private/on-device), Online (external processing; only if the user enables it), and Automatic (try a supported offline engine first, then ask before switching to an online service).
- Do not silently fall back from offline to online. If offline recognition is unavailable or fails, explain the reason and let the user choose whether to retry, select another offline engine, or use an online option.
- Do not send the same audio to several cloud providers simultaneously by default. Multiple-provider comparison is a controlled test using non-sensitive sample audio and explicit consent, not routine production behaviour.
- Retain the original recognition result and identify which engine produced it. If an engine returns alternatives/confidence, use them as signals, not as a guarantee of correctness.
- A user may retry the same recording with another available engine and compare the transcripts before choosing one.

## Personal correction learning

The existing speech-correction tests demonstrate a foundation for extracting personal corrections from transcript edits, including names and multi-word phrases, applying whole-phrase matching, and preferring the longest phrase. The intended learning workflow is:

1. Save the raw transcript as the baseline.
2. Let the user edit the transcript normally.
3. Compare the baseline with the user's saved edit to identify likely phrase-level corrections (for example, Forge X becomes ForgeX).
4. Do not treat every edit as a reusable correction. Ignore ordinary sentence rewrites, ambiguous edits, and changes that cannot be confidently aligned.
5. Present a small confirmation such as: “Remember this correction for future voice input?” The user can accept, reject, or undo it.
6. Store accepted mappings locally in the speech-correction dictionary.
7. On future transcription, apply approved mappings only at safe phrase/word boundaries, with case-aware handling and longest-phrase-first matching.
8. Keep the original raw transcript available so the user can undo the automatic correction.
9. Allow the user to review and delete learned corrections. Clear All Data removes them; full backup/restore preserves them.

The correction layer runs after recognition and before the existing punctuation/layout formatter. It must not train or upload user audio to a cloud model. It learns the user's preferred spelling/phrase mapping locally, not their voice or a general-purpose speech model.

## Evaluation before choosing defaults

Use the same consented, non-sensitive test phrases and recordings for every candidate. Include:
- Nigerian English accents and natural speaking pace;
- names, local names, product names and user-defined vocabulary;
- code-switching and common local expressions where supported;
- short commands and longer dictation;
- noisy and quiet environments;
- punctuation/layout commands separately from ordinary words.

Measure word error rate (WER), phrase/name accuracy, latency, memory/CPU use, model download size, offline operation after first download, browser/device compatibility, failure/recovery behaviour, privacy, licence and total cost. Do not declare a winner without actual tests on supported target devices.

## Research references

- MDN Web Speech API on-device recognition and language-pack availability: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API
- MDN SpeechRecognition browser availability and remote-service caveat: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition
- whisper.cpp WASM example and performance/model-size notes: https://github.com/ggml-org/whisper.cpp/tree/master/examples/whisper.wasm
- sherpa-onnx supported platforms and ASR modes: https://github.com/k2-fsa/sherpa-onnx

## Current decision

This document records a proposed multi-engine architecture and the user's requested direction. It does not approve a specific engine, hosted provider, audio-routing default, or production integration. Benchmark candidates and obtain owner approval before implementation.
