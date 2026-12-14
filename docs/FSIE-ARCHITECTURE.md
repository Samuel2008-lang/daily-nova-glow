# ForgeX Speech Intelligence Engine (FSIE)

Status: **Initial deterministic text-processing package implemented and integrated into Daily Nova's shared recognition hook.** Package API and behaviour are covered by unit tests; CI verification is in progress. Recognition-provider selection, offline model integration, safe session-scoped learning, and full browser/device voice QA remain separate work.

## 1. Product boundary

FSIE is a reusable ForgeX Digital component that accepts recognised text and returns processed text.

**FSIE is not speech recognition.** It does not capture audio, access a microphone, convert audio into words, load an acoustic model, or choose a recognition provider.

The responsibilities remain separate:

- **Recognition provider:** converts audio into raw text. Daily Nova currently uses device/OS recognition on native builds and browser Web Speech where supported on web.
- **FSIE:** processes the recognised text using deterministic formatting rules and explicitly supplied correction mappings.
- **ForgeX SR:** a possible future speech-recognition product/model. It is not FSIE and has not been selected, built, or integrated.

Any compatible recogniser can pass its text output to FSIE. Whisper Tiny Multilingual remains a separate optional recognition-model candidate; it is not included in FSIE and has not been integrated.

## 2. Confirmed implementation

Package directory: `packages/fsie/`

Package name: `@forgex/fsie`

Initial package version: `0.1.0`

Public API:

```ts
processSpeechText(input, options?)
```

The function returns:

- `text`: the processed text;
- `appliedCorrections`: the explicit correction mappings that actually matched.

Supported operations:
- Convert supported spoken punctuation phrases to punctuation symbols.
- Convert spoken new-line and new-paragraph commands to line breaks.
- Normalise spacing and sentence-start capitalisation.
- Apply explicitly supplied, case-insensitive, whole-phrase corrections.
- Prefer longer matching phrases over shorter overlapping phrases.
- Preserve words for which no correction mapping was supplied.

Formatting can be disabled with `format: false` while explicit correction mappings remain available.

## 3. Local-only and privacy properties

The FSIE implementation is deterministic and has no runtime dependency on:
- network requests or hosted services;
- AI or generative models;
- speech-recognition models;
- audio capture or microphone permissions;
- app storage, databases, or a shared vocabulary store.

The host application supplies correction mappings. Daily Nova reads its own personal correction profile and passes those mappings into FSIE. FSIE itself does not persist, synchronise, export, or train on them.

Each integrating app must continue to use its own isolated local profile. Daily Nova user content, audio, transcripts, and personal corrections must never be used to train ForgeX SR or another shared recognition model.

## 4. Reuse and packaging

The package is kept inside the existing repository without moving the Daily Nova app root or introducing a monorepo workspace migration.

- Package source: `packages/fsie/src/index.ts`
- Package tests: `packages/fsie/src/index.test.ts`
- Package manifest: `packages/fsie/package.json`
- Package TypeScript build: `packages/fsie/tsconfig.json`
- Usage and package boundary: `packages/fsie/README.md`

Build the package from the repository root with:

```sh
npm run build:fsie
```

The package emits JavaScript and TypeScript declarations into `packages/fsie/dist`. Once built, the package directory can be packed as a local npm tarball and installed by another app without a hosted runtime service. Publication to a public registry is not required.

Daily Nova currently imports the package source directly through its shared speech-recognition hook. This ensures all existing hook consumers use the same processing engine without changing their microphone UI.

## 5. Current limitations and follow-up work

The initial formatter intentionally carries forward the existing supported command vocabulary and sentence formatting behaviour. It is not yet a context-aware natural-language punctuation classifier. For example, ordinary uses of words such as "comma" or "period" may still be interpreted as commands. This must be improved with explicit tests so ambiguous ordinary words are preserved.

The existing learning callback also has a separately documented session-boundary defect: it can compare an emitted voice segment with the entire editor content, including pre-existing or manually typed text. Do not treat the current learning behaviour as fully safe or complete. The next learning work must associate each dictation with the exact inserted range/session and skip ambiguous edits.

Not yet implemented or approved:
- acoustic speech recognition inside FSIE;
- Whisper, sherpa-onnx, or other model/runtime integration inside FSIE;
- ForgeX SR model training or inference;
- cloud vocabulary synchronisation or shared training;
- automatic correction inference without an explicit supplied mapping;
- a hosting service or online runtime.

## 6. Verification requirements

- Unit tests cover empty input, punctuation formatting, layout commands, explicit corrections, whole-word boundaries, longest-phrase precedence, and preservation of uncorrected words.
- CI runs the complete Daily Nova test suite and separately builds the standalone FSIE package.
- The shared Daily Nova hook must use FSIE for both native and browser recognition results.
- Web preview testing is required for actual user-visible voice behaviour.
- Native APK and physical-device testing remain deferred under the current web-only Stage 5 scope.

**Completion status:** FSIE's first deterministic text-processing package is implemented. This does not mean speech recognition, optional offline models, safe correction learning, or the entire Stage 5 speech work is complete.
