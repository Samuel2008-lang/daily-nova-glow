# ForgeX Digital Personal Voice Engine — Architecture

Status: approved product direction and package strategy; implementation and recognition-provider selection remain pending.

## 1. Product direction

The Personal Voice Engine is reusable technology developed by ForgeX Digital. Daily Nova is its first integration. Other ForgeX applications, including Nova Companion, may integrate the same package later.

The engine should provide accurate, natural voice transcription while preserving the speaker's wording and meaning. It must not paraphrase, summarize, or silently rewrite what the user said.

The engine is designed as a standalone TypeScript package inside a shared development workspace (Option A), initially alongside Daily Nova. The package is intended to be independently testable and reusable; the workspace/package structure must be introduced carefully after inspecting the current repository build and dependency setup.

Proposed package name: `@forgex/personal-voice-engine`. This is a working name, not a published or existing package.

## 2. Invisible-by-default user experience

The voice engine should manage its internal behaviour automatically. Daily Nova must not expose a dedicated voice-engine settings area or technical configuration controls.

Do not expose:
- Offline/online/automatic mode selectors.
- Recognition-engine or provider selectors.
- Personal vocabulary or correction-learning settings.
- Learning counters, confidence controls, or technical diagnostics.
- Advanced transcription configuration menus.

The app should not require users to understand how recognition, formatting, or vocabulary learning works.

The app may occasionally ask for optional feedback about transcription quality and reliability. Feedback must be dismissible, infrequent, and never interrupt active writing. It must not automatically attach microphone recordings, raw transcripts, edited content, or other private entries. Any feedback submission must clearly explain what information is sent.

**Privacy boundary:** removing settings does not authorise silent external audio processing. If a recognition path would send audio off-device, the user must receive a clear contextual disclosure and make an explicit choice before that processing occurs. Do not silently switch from on-device recognition to a remote service. Avoid repeated prompts once a valid choice is remembered where legally and technically appropriate, but never hide a material change in processing.

## 3. Core architecture

Keep recognition providers interchangeable behind a stable adapter interface. Separate recognition from transcript processing so formatting and vocabulary learning can be reused even when the underlying speech provider changes.

Conceptual layers:
1. **Recognition adapters** — browser/device recognition, offline local models, and optional hosted providers.
2. **Transcript capture** — preserve the raw recognition output and engine metadata.
3. **Conservative text processing** — apply only supported vocabulary corrections and spoken formatting commands.
4. **Personal vocabulary learning** — learn high-confidence word/phrase corrections from the user's edits, locally.
5. **App integration** — deliver the resulting text to the active editor without owning the app's notes, diary, journal, or other content.

The package should accept injected platform, recognition, and storage adapters where needed. Avoid coupling the shared package to Daily Nova's React components, routes, storage keys, Capacitor plugin setup, or UI.

## 4. Spoken punctuation and layout formatting

Formatting applies to the original raw speech-recognition transcript before it is inserted into the editable field.

Examples of explicit spoken commands may include:
- "comma" → `,`
- "full stop" or "period" → `.`
- "question mark" → `?`
- "exclamation mark" → `!`
- "new line" → line break
- "new paragraph" → paragraph break

The command vocabulary may expand after design and tests. Recognition must be context-aware: ordinary spoken words such as "comma" or "period" must not automatically become punctuation when they are part of the sentence's intended wording. When command intent is ambiguous, preserve the spoken words rather than guessing.

### Strict punctuation protection

- Do not learn punctuation from user edits.
- Do not use user-entered punctuation as training data or correction mappings.
- Do not re-run the spoken formatter on text after the user has begun editing it.
- Do not add, remove, normalize, or rewrite punctuation that the user manually entered.
- Punctuation-only differences must never create vocabulary corrections.
- Personal learning is limited to eligible words and phrases, not punctuation, spacing, or layout.
- Avoid automatic sentence-ending punctuation or capitalization changes after user editing. Any automatic cleanup belongs only to the initial raw-transcript processing stage and must be explicitly tested.

The formatted transcript becomes ordinary editable text. From that point onward, user edits must be preserved as entered.

## 5. Silent, confidence-gated personal vocabulary learning

The engine may learn a user's preferred spelling for names, brands, technical terms, local expressions, and recurring vocabulary from corrections they make after transcription.

Learning should be silent during ordinary use; do not ask the user to confirm every correction and do not expose a vocabulary-management settings page.

Learning safeguards:
1. Compare the original recognized words with the user's final edited words.
2. Exclude punctuation, whitespace, layout, and formatting differences from learning.
3. Ignore ordinary rewrites, sentence restructuring, ambiguous alignments, long unrelated replacements, and low-confidence edits.
4. Learn only conservative word/phrase substitutions supported by reliable alignment and sufficient confidence/repetition.
5. Apply learned mappings only at safe word/phrase boundaries; prefer the longest matching phrase and handle casing carefully.
6. Preserve the user's final edit exactly. Never run correction or formatting passes over the text after editing begins.
7. Keep learning data local to the app by default. Provide app-level data deletion/backup handling through the host application's existing data controls, not a new voice settings page.

The precise confidence/repetition policy must be defined and unit-tested before implementation. Do not assume every difference between an initial transcript and a saved note is a correction.

## 6. App isolation and reuse

The shared package contains reusable processing logic and provider interfaces. Each integrating app supplies its own local storage adapter/profile.

Default isolation:
- Daily Nova has its own personal vocabulary profile.
- Nova Companion has a separate personal vocabulary profile.
- Other applications have separate profiles.
- No app automatically reads another app's learned vocabulary or personal content.

Cross-app vocabulary transfer is not part of the initial implementation. It would require a separately approved, user-controlled export/import design.

## 7. Recognition engine candidates — research, not selection

No recognition engine or hosted provider has been selected or integrated.

### Offline candidates
- **whisper.cpp WebAssembly:** candidate for local multilingual recognition; model download size, memory, latency, browser compatibility, and Nigerian-English accuracy require measurement.
- **sherpa-onnx:** candidate for local streaming/non-streaming recognition across web and native platforms; model-specific accuracy, size, latency, and licence require evaluation.
- **Browser/device on-device Web Speech:** use only where on-device recognition and the required language pack are explicitly available and verified.

### Online candidates
- **Browser Web Speech:** browser-managed; availability and remote-processing behaviour vary. It is not guaranteed to be offline, provider-independent, or unlimited.
- **Hosted providers:** optional future adapters only. Any provider requires review of privacy, Nigerian-English performance, cost, reliability, terms, account eligibility, and secure credential handling.

Never describe browser Web Speech as guaranteed offline. Never send audio to multiple remote providers simultaneously in normal product use.

## 8. Evaluation requirements

Benchmark candidates using consented, non-sensitive test recordings. Include Nigerian English accents, local names, brands, technical vocabulary, natural speaking pace, longer dictation, noisy/quiet environments, and code-switching only where supported.

Measure:
- Word error rate and phrase/name accuracy.
- Latency and recovery after errors.
- CPU, memory, battery impact, and model download/storage size.
- Offline operation after required model assets are available.
- Browser/device compatibility.
- Language and dialect support.
- Privacy and audio-processing path.
- Licence, operating cost, and long-term availability.

Do not choose a default engine based only on documentation or marketing claims. Real-device tests are required.

## 9. Workspace and package strategy — Option A approved

Use a shared development workspace with the app and reusable package separated conceptually:

```text
daily-nova-glow/                 # Existing repository; keep the app at its current root initially
├── src/                         # Existing Daily Nova application
├── package.json                 # Existing app/tooling manifest
└── packages/
    └── personal-voice-engine/
        ├── src/
        │   ├── recognition/
        │   ├── formatting/
        │   ├── vocabulary/
        │   ├── learning/
        │   └── adapters/
        └── tests/
```

This is the proposed low-risk initial layout, not an existing implementation. Repository inspection found that Daily Nova currently lives at the repository root, its root package manifest is private and has no declared workspaces, Vite aliases resolve directly to ./src, TypeScript includes ./src, and CI runs npm ci from the repository root. Therefore, do not move the existing app into an apps/ directory as part of the first step. Keep the app root intact and add the engine under packages/; only introduce workspace/package-manager configuration after testing the impact on npm/Bun lockfiles, Vite, TypeScript, Capacitor, and CI. Before changing package management:
- Inspect the existing Vite/Capacitor project root, CI, lockfile, scripts, aliases, tests, and deployment assumptions.
- Plan a low-risk migration that preserves the current app and branch workflow.
- Keep the shared engine independent of Daily Nova-specific UI and storage.
- Add package-level tests and integration tests.
- Do not merge to `main` without explicit owner approval.

Start inside the shared workspace. Once stable, the package can be published or moved to a separate repository if that becomes useful. Publishing to npm is not required for the first integration.

## 10. Current implementation inspection

The current Daily Nova code inspected on `setup/development-workspaces` includes:
- `src/lib/speech-format.ts`: converts literal punctuation/layout phrases with broad regular expressions, normalizes spacing, capitalizes sentences, and adds final punctuation. This can mistake ordinary words like "comma" for commands and currently changes more than punctuation commands alone.
- `src/lib/speech-corrections.ts`: stores phrase mappings in the `dailynova_speech` IndexedDB database with a localStorage fallback; extracts edits using word-level LCS alignment; applies longest phrases first.
- `src/hooks/use-speech-recognition.ts`: contains separate native Capacitor and browser Web Speech paths; both currently request `en-US`, format the raw transcript, apply learned corrections, emit the resulting text, and expose a `learnCorrections(finalText)` callback.
- The current correction extractor compares token text after removing punctuation for alignment, but its same-word casing logic and edit extraction still need dedicated tests to prove punctuation cannot be learned or altered.
- Current hook code stores emitted formatted/corrected text for later comparison with the final edited text. The UI call sites that invoke `learnCorrections` must be traced before changing learning behaviour.

These observations are source inspection, not end-to-end accuracy results. The full integration call-site audit is still pending.

## 11. Required tests before voice work can be called complete

- Explicit spoken punctuation/layout commands convert correctly.
- Ordinary literal words such as "comma" and "period" remain words when command intent is unclear.
- User-entered punctuation remains exactly as entered after transcription is inserted.
- Formatter never runs again on user-edited text.
- Punctuation-only, whitespace-only, and layout-only edits never create vocabulary mappings.
- Vocabulary learning rejects ambiguous rewrites and unrelated sentence edits.
- Repeated high-confidence word/phrase corrections can be learned silently.
- Longest phrase matching, word boundaries, casing, and contractions behave correctly.
- Raw transcript and final user edit are not silently overwritten.
- Each app's learning profile is isolated.
- Clear All Data and full backup/restore correctly handle the app's own learning data.
- Recognition failure does not silently route audio to an online provider.
- No voice settings page, engine selector, learning controls, or routine confirmation prompts are exposed.
- Optional feedback is infrequent, dismissible, and contains no recordings or private transcript content by default.

## 12. Current status

Approved:
- Reusable ForgeX Digital Personal Voice Engine direction.
- Option A: package inside a shared development workspace alongside Daily Nova.
- Daily Nova as the first integration.
- No user-facing voice settings/configuration.
- Occasional, optional feedback about transcription quality.
- Silent, conservative vocabulary learning.
- Strict separation between spoken punctuation formatting and user-entered punctuation.
- Separate local learning profiles per app by default.

Not yet done:
- Full UI call-site trace for `learnCorrections`.
- Package/workspace migration design based on full repository configuration.
- Confidence-gated learning implementation.
- Context-aware spoken-command detection.
- Offline/online engine benchmark on target devices.
- Provider selection or integration.
- End-to-end voice regression testing.

No code implementation or provider selection is authorised by this architecture update alone. Continue with source inspection and a migration plan before restructuring the repository.


## 13. UI integration call-site audit — 2026-12-13

The repository source tree was inspected on `setup/development-workspaces`. The current app-level consumers of `useSpeechRecognition` are:

| Consumer | Recognition result destination | Learning call |
|---|---|---|
| `src/pages/Notes.tsx` | Appends transcript to `noteContent` | `learnCorrections(noteContent)` during save |
| `src/pages/Diary.tsx` | Appends transcript to `currentEntry` | `learnCorrections(currentEntry)` during save |
| `src/pages/Journal.tsx` | Appends transcript to `currentEntry` | `learnCorrections(currentEntry)` during save |
| `src/components/QuickCapture.tsx` | Appends transcript to Quick Capture `text` | `learnCorrections(text)` during save |

No additional `useSpeechRecognition` call sites were found in the inspected application source tree. Tasks, Timeline, Settings and App do not directly use this hook.

### Confirmed learning-boundary defect

Both native and browser hook implementations keep an array of emitted transcript segments. At save time, each emitted segment is independently compared against the **entire final editor text**:

```ts
for (const segment of segments) {
  for (const fix of extractCorrections(segment, finalText)) {
    await recordSpeechCorrection(fix.heard, fix.corrected);
  }
}
```

This comparison is not a reliable way to isolate what the user corrected. The final editor may contain:
- Text that existed before the voice session (especially when editing an existing note, diary entry, or journal entry).
- Multiple separate voice insertions.
- Text typed manually before or after dictation.
- Reordered, moved, or rewritten content.

Consequently, the current learner can compare a short voice segment with unrelated surrounding text and may infer incorrect word mappings. This is a correctness issue, not merely a missing test. It must be fixed before silent learning is considered safe.

### Integration implications

- The host editor owns the complete content; the voice engine should not own or overwrite it.
- Recognition should return a distinct transcription result/session identifier and enough provenance to associate that result with the exact text inserted by the host.
- The host integration must preserve a baseline/snapshot or explicit insertion range for each dictation session. Learning should compare only the original recognized words with the corresponding user-edited words—not the entire note or entry.
- If the inserted range can no longer be identified reliably because the user substantially rewrote or moved content, skip learning. A missed learning opportunity is safer than teaching a wrong correction.
- Multiple dictation sessions in one editor must be tracked independently.
- Existing content and manually typed text must never become training examples.
- Save flows currently invoke learning with `void` and do not wait for it. The package API should define safe asynchronous failure handling so a learning/storage error cannot block saving the user's entry or produce an unhandled rejection.

### Next implementation sequence

1. Design a session-scoped transcript result contract and editor insertion tracking, without changing user-facing UI.
2. Add pure tests for baseline content, existing-entry edits, multiple dictation sessions, manually typed text, punctuation-only edits, moved text, ambiguous rewrites, and session cancellation.
3. Define conservative confidence gates; if alignment is ambiguous, learn nothing.
4. Only then extract reusable formatting/vocabulary/learning logic into `packages/personal-voice-engine`.
5. Integrate the package into Notes, Diary, Journal and Quick Capture through a thin app adapter; preserve existing microphone controls and no-settings product decision.
