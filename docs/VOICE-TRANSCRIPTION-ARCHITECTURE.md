# ForgeX Digital Personal Voice Engine — Architecture

Status: approved architecture; deterministic FSIE text-processing package is implemented and integrated with shared speech-recognition call sites. Recognition-provider selection and device-level accuracy evaluation remain pending.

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

A conservative learning gate is implemented: learning is limited to a previously empty editor, one dictated segment, and matching word counts. This is a mitigation, not proof of exact insertion-range alignment; equal-word-count manual edits can still be ambiguous. Exact editor insertion-range tracking and a fully specified confidence/repetition policy remain open. Do not assume every difference between an initial transcript and a saved note is a correction.

## 6. App isolation and reuse

The shared package contains reusable processing logic and provider interfaces. The current implementation includes the standalone deterministic TypeScript package `packages/fsie`, built separately in CI. FSIE performs text-in/text-out formatting and explicit learned corrections; it is not a speech-recognition model or hosted AI service. Each integrating app supplies its own local storage adapter/profile.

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


## 14. Owner decision — multiple engines, free-first online strategy (2026-12-13)

The owner has explicitly chosen:
- **Engine architecture: multiple.** The reusable voice engine should support multiple recognition adapters in both offline and online categories. This is an architectural capability, not an instruction to run every engine simultaneously.
- **Online cost priority: free-first.** Prefer usable no-cost allowances and free-to-run options, then the lowest-cost provider that meets the quality, privacy, reliability, language and technical requirements. Avoid unexpected paid usage.

### Proposed routing behaviour

1. Maintain interchangeable adapters for the approved offline and online candidates.
2. Use one recognition engine for an ordinary transcription session; do not send the same audio to multiple remote providers in parallel.
3. Where the user has explicitly permitted the relevant external processing route, the orchestrator may attempt a sequential fallback to another approved provider after a technical failure. A fallback must never silently cross from offline to online or to a provider outside the user's disclosed/approved consent.
4. Preserve the raw transcript, provider/engine identifier, and session metadata so results can be compared and diagnosed.
5. Offer a user-initiated retry/compare action where useful. Do not replace an existing transcript automatically with a different engine's output.
6. If an online free allowance is exhausted or the account has no remaining free credit, stop using that provider rather than silently incur charges. Paid usage must remain disabled unless a separately authorised billing arrangement and spending controls are established.
7. If all eligible engines fail, report that transcription failed and preserve the user's ability to retry. Never silently upload audio elsewhere.

### Candidate classification — research snapshot, 2026-12-13

**Offline/local candidates**
- **whisper.cpp (including its WebAssembly route):** open-source software; no per-minute transcription API charge. Model files must be downloaded, and local CPU/RAM/storage/battery costs apply. Browser/WASM compatibility and Nigerian-English performance require measurement.
- **sherpa-onnx:** open-source software; no per-minute transcription API charge. Model selection, platform integration, device performance and Nigerian-English accuracy require measurement.
- **Browser/device Web Speech on-device mode:** potentially no provider API charge and can work offline after a language pack is installed, but only where the browser explicitly supports on-device recognition and the required language pack. Browser support is limited/uneven. Ordinary browser Web Speech may use remote recognition and must not be labelled offline.

**Online candidates**
- **Browser Web Speech remote mode:** no direct per-minute API bill to Daily Nova in the normal browser-managed flow, but the browser/vendor controls the recognition service and audio processing. Availability, privacy terms, quality and billing arrangements are outside Daily Nova's control. Treat as a conditional adapter, not a dependable universal free provider.
- **AssemblyAI:** current public pricing page advertises a free tier with up to 185 hours of pre-recorded transcription and 333 hours of streaming transcription, no credit card required to start. Paid published examples include $0.15/hour for Universal-2 and $0.21/hour for AssemblyAI-STT-3.7. Verify account limits, model availability, retention and current terms before use.
- **Deepgram:** current public pricing advertises $200 starting credit, no credit card required to start, then usage-based charges. The provider advertises approximately 43,000 minutes of Nova-3 transcription for the credit; exact model, language and usage rates must be checked before integration.
- **Google Cloud Speech-to-Text:** current pricing lists a 60-minute monthly free allowance for certain V1 standard SKUs, then usage charges (published standard rates vary by data-logging configuration). V2 has separate pricing. Do not assume the V1 allowance applies to V2 or all models.
- **OpenAI transcription:** paid API usage; current published gpt-transcribe estimate is $0.0045/minute, and gpt-live-transcribe is $0.017/minute. No general free API transcription allowance is assumed.

Prices and free allowances are provider-published snapshots and may change. They are not guarantees of lifetime free service. Additional hosting, secure proxy, storage, tax, currency conversion and operational costs may apply. Do not commit to a provider on pricing alone.

### Free-first provider policy

- Evaluate AssemblyAI and Deepgram first for hosted candidates because their current public entry offers are comparatively generous; keep browser-managed recognition and Google Cloud as conditional alternatives.
- Do not choose a permanent online primary until real Nigerian-English tests and privacy/terms review are complete.
- Prefer a provider's no-cost tier/credits while they last. Set explicit usage ceilings and alerts where supported.
- When a free quota is exhausted, stop or ask for a separately approved paid route; do not automatically start billing.
- Keep API keys and provider credentials on a controlled server-side component, never in the web client or repository.
- Any provider account, contract, or payment setup must comply with provider age/eligibility terms and be handled by an eligible adult/organisation where required.

### Privacy and consent requirements

- Microphone activation remains user-initiated.
- Offline recognition is preferred whenever suitable and available.
- Before audio is sent off-device, provide clear contextual disclosure naming the external-processing nature of the route and obtain an explicit user choice.
- Remembering a choice must not conceal a material change of provider or processing purpose.
- Automatic sequential fallback is permitted only among providers covered by the user's explicit consent; otherwise ask again or stop.
- No parallel multi-provider cloud uploads in ordinary use.
- Do not store recordings by default. Keep transcript and engine metadata local unless the user separately chooses an explicitly described action.

### Decision status

The multi-engine architecture and free-first priority are **owner-approved**. The candidate list and routing policy above are the approved direction for evaluation and design. **No individual recognition engine, online provider, free-tier account, paid plan, or integration has been selected or authorised.** Real-device benchmarking and privacy/terms review remain prerequisites.


## 15. Additional research — open-source self-hosted online recognition and model delivery (2026-12-13)

The owner asked whether online transcription can be open-source and free to run without a hosted transcription API. The answer is yes: open-source recognition software can be deployed as a service that Daily Nova calls over HTTPS/WebSocket. The software licence may permit use without per-minute vendor fees, but the hosting machine, bandwidth, storage, monitoring, security maintenance and operations are not automatically free.

### Open-source online/server candidates

| Candidate | Recognition engine / server role | Relevant capabilities | Main trade-off |
|---|---|---|---|
| **faster-whisper + ScribeCrate Live** | Self-hosted Whisper-compatible server wrapper using faster-whisper/WhisperLive | REST and WebSocket live transcription; CPU and NVIDIA GPU deployment; model selection; server-side processing | Host must have enough RAM/compute; GPU hosting can be expensive; benchmark Nigerian English and latency. |
| **sherpa-onnx WebSocket server** | Recognition runtime with its own streaming server/client examples | Streaming and non-streaming recognition; CPU/server deployment; broad runtime support | Requires careful model selection and operating the service; model quality and server scaling must be tested. |
| **Vosk server / Vosk API** | Open-source ASR runtime suitable for local or server deployment | Streaming recognition; server and client APIs; relatively lightweight model options | Model language coverage and accuracy vary; test the exact Nigerian-English use case before choosing. |
| **whisper.cpp server** | Local/server HTTP inference and a WebAssembly browser example | Open-source Whisper inference; server use and in-browser local inference are possible | Browser WASM performance is limited; small models are more practical than large ones on ordinary devices. |

Research references:
- sherpa-onnx repository and supported server/platform capabilities: https://github.com/k2-fsa/sherpa-onnx
- ScribeCrate Live self-hosted real-time Whisper server: https://github.com/hwdsl2/scribecrate-live
- ScribeCrate file transcription server: https://github.com/hwdsl2/scribecrate
- Vosk API repository (Apache-2.0): https://github.com/alphacep/vosk-api
- whisper.cpp WASM browser example and performance notes: https://github.com/ggml-org/whisper.cpp/tree/master/examples/whisper.wasm
- whisper.cpp model disk/memory table: https://github.com/ggml-org/whisper.cpp#memory-usage

These are candidates, not selected production services. A self-hosted endpoint is still an online route: audio leaves the user's device and reaches ForgeX Digital's server. It therefore needs the same explicit disclosure and user choice as a third-party cloud provider. The service also needs HTTPS/WSS, authentication, abuse controls, rate limits, request-size limits, deletion/retention rules, monitoring, patching and a documented outage/fallback policy. Do not expose a raw inference server directly to the public internet.

### Updated candidate map

**On-device/offline candidates**
- sherpa-onnx local runtime.
- whisper.cpp (native/WASM route).
- Vosk local runtime as a possible lightweight alternative.
- Browser on-device Web Speech only where the browser explicitly supports it and a required language pack is installed; never assume ordinary Web Speech is offline.

**Online candidates**
- Self-hosted: faster-whisper/WhisperLive via ScribeCrate Live; sherpa-onnx streaming server; Vosk server.
- Hosted free-tier/credit candidates: AssemblyAI and Deepgram, subject to current account quotas and terms.
- Conditional: browser-managed Web Speech and Google Cloud's limited free allowance.
- Paid comparison only: OpenAI transcription unless a documented free offer becomes available.

### Model-size and installation policy

Do not bundle several large recognition models inside the base Daily Nova web or native application. That would unnecessarily increase initial download/install size and update size.

Proposed model delivery:
1. Keep the base app small and ship the recognition runtime/adapter only where technically justified.
2. Download one default offline model as a separate, versioned model asset after the user first chooses voice input and has a suitable connection. Clearly show its approximate download size before downloading.
3. Cache the model locally and reuse it across sessions. Do not redownload it each time.
4. Keep a second offline engine/model as an optional fallback download. Download it only when needed or when the user explicitly chooses the fallback path; do not require both models for first use.
5. Provide a way to remove optional model assets to reclaim storage, while warning that offline recognition will then require another download.
6. Verify model checksums, compatibility and licensing; handle interrupted downloads and insufficient storage safely.
7. If no offline model is installed, explain that offline voice input is unavailable rather than silently switching to an online service.

For browser delivery, investigate lazy-loaded WASM and model assets, browser cache/IndexedDB storage, WebGPU availability, memory limits, and model download size. For native Capacitor builds later, evaluate platform-specific runtime packaging and model download separately; do not add a large model to the APK by default. Native packaging/device testing remains deferred under the current web-only development scope.

### Fallback policy refinement

- Maintain adapters for multiple engines, but run one engine per ordinary session.
- For a local/offline failure, try a second locally installed model only if it is available and compatible. Otherwise report the issue and offer an optional model download when online.
- For an online failure, sequentially retry only another endpoint the user has explicitly consented to. This may include a self-hosted ForgeX endpoint or an approved third-party provider.
- Never silently switch from local to remote processing, or to a provider not covered by the user's consent.
- Exhausted free credits/quotas must disable that provider route until the allowance resets or a separately authorised paid route is configured. Never silently trigger a bill.
- Preserve raw transcript, engine/provider ID, model version, timestamps and error metadata locally for safe comparison/diagnostics; do not retain audio by default.
- Do not run all candidates in parallel.

### Evaluation before selection

Run a small, controlled proof-of-concept comparing:
- one compact local model from sherpa-onnx or Vosk;
- one compact whisper.cpp WASM/native model;
- one self-hosted online endpoint (initial candidate: ScribeCrate Live/faster-whisper);
- one free-tier hosted service (initial comparison: AssemblyAI or Deepgram).

Use the same consented, non-sensitive Nigerian-English samples and measure word error rate, local names/technical vocabulary, latency, device memory/CPU/battery, download size, server cost per hour, concurrent-user capacity, service reliability, privacy/retention and licence. Do not declare a winner from vendor benchmarks alone.

**Decision status:** The owner-approved multi-engine and free-first architecture is retained. This research adds self-hosted open-source online engines and lazy model downloads to the evaluation plan. No engine, model, hosting provider, or third-party API has been selected or integrated.
## 16. Owner decision — one offline model, zero-paid online policy (2026-12-13)

The owner clarified the storage and cost constraints:
- Use **one offline recognition model only** in the product; do not require multiple offline models to be installed or stored.
- Online recognition may have multiple adapters and sequential fallback.
- Daily Nova is intended to remain completely free. Do not build a paid feature, subscription, automatic billing, or provider route that can incur charges.
- Free credits/trials are not treated as permanent free infrastructure. When a free allowance ends, that provider route must stop.

### Single offline model recommendation (provisional technical choice)

Recommend **sherpa-onnx with one compact int8 English streaming Zipformer model** as the first and only offline model candidate:
- sherpa-onnx supports local recognition, streaming/non-streaming, JavaScript/WebAssembly, Android/iOS and desktop platforms: https://github.com/k2-fsa/sherpa-onnx
- The documented sherpa-onnx-streaming-zipformer-en-2023-06-26 int8 archive includes a 68 MB encoder plus small decoder/joiner/token files (roughly 70 MB of model assets): https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-transducer/zipformer-transducer-models.html
- The model documentation states it is English-only and trained on LibriSpeech. That does **not** establish Nigerian-English accuracy. A real Nigerian-English test is required before shipping.
- This is a capacity-first recommendation, not a claim that accuracy has been proven superior. The app should contain only this one selected offline model. If benchmarking shows unacceptable accuracy or latency, replace it with one better candidate; do not ship both as mandatory/offline alternatives.
- Model download should remain separate from the base app, versioned, integrity-checked, cached locally, and removable. Show size and obtain the user's choice before downloading. If the model is not installed, offline transcription is unavailable; do not silently upload audio.
- Runtime/WASM size, peak memory, startup time, battery and actual mobile-browser performance still need measurement.

Whisper.cpp remains a useful benchmark/reference, not a second shipped offline model. Its official memory table lists tiny at 75 MiB disk/~273 MB RAM and base at 142 MiB/~388 MB RAM: https://github.com/ggml-org/whisper.cpp#memory-usage. The product should not download or bundle those models alongside the chosen sherpa model.

### Online candidates under a strict no-paid rule

There is no dependable, unlimited, production-grade public online transcription service that I could verify as permanently free with no infrastructure cost. Classify the candidates carefully:

1. **Browser-managed Web Speech API — conditional zero-direct-bill adapter.** Daily Nova does not pay a per-minute API invoice or operate the recognition server, but browser implementations may send audio to a vendor's remote service. Availability, quality, provider terms, privacy, and behaviour differ by browser. It is not an open-source, provider-independent or guaranteed cross-browser backend. Use only where supported, with explicit disclosure and user choice. MDN explains that ordinary recognition may use a remote service, while the API also has a separate on-device language-pack mode: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API.
2. **Self-hosted open-source engine — no model/API licence fee, but not automatically zero-cost.** faster-whisper/WhisperLive, sherpa-onnx server and Vosk server can be operated on infrastructure we control. Compute, bandwidth, electricity, storage, uptime, security and maintenance still have costs. Do not launch a public production endpoint until existing infrastructure can support it at zero incremental cost and security/reliability checks pass.
3. **AssemblyAI — limited free allowance, not lifetime-free.** The current pricing page advertises up to 185 hours pre-recorded and 333 hours streaming without a card, but its support article describes a $50 limited trial that stops when credits are used and requires upgrading to continue. Because the provider's own public descriptions differ, do not assume the larger quota is guaranteed; verify in the account/contract before any experiment. Do not integrate as a permanent free production dependency. https://www.assemblyai.com/pricing and https://support.assemblyai.com/articles/5370767329-can-i-sign-up-for-free.
4. **Deepgram — limited promotional credit, not lifetime-free.** The current page advertises $200 credit, no card required and no expiry for the credit; after it is consumed, usage is paid. This does not meet the permanent no-paid requirement. Keep out of production unless the owner later changes the no-paid rule. https://deepgram.com/pricing.
5. **Google Cloud Speech-to-Text — limited free allowance then paid.** Not suitable for the no-paid product rule.
6. **OpenAI transcription — paid API.** Excluded from product integration under the owner's instruction.
7. **PlotWeaver STORM ASR 2.0 — strong Nigerian-language candidate, but paid after a short trial.** Its own December 2026 benchmark reports 4.6% word error rate on its Nigerian-English test group and supports Nigerian English, Pidgin, Yoruba, Hausa, Igbo and code-mixed speech. However, the benchmark is provider-published (not an independent evaluation), the API starts with a 100-minute/7-day trial requiring a card on file, and ongoing usage is paid. It is therefore not eligible for Daily Nova's no-paid production route. It may inform what a good Nigerian-English benchmark should test, but do not sign up or integrate it. https://www.plotweaver.app/research/storm-asr-2-0-benchmark and https://www.plotweaver.app/api-reference.

### Strict no-billing behaviour

- No paid provider credentials or payment method should be configured for the production app.
- Never add auto-recharge, automatic top-up, paid fallback or subscription logic.
- If a trial/credit-only adapter is used in a controlled development test, keep it out of the production path and stop it at zero balance.
- If a free provider allowance ends, disable that adapter and continue with the one installed offline model or another genuinely zero-cost route.
- No online fallback is allowed unless the user has explicitly consented to that specific off-device processing route.
- Never run multiple providers in parallel.
- Do not claim that a free trial or initial credit makes an online provider permanently free.

### Current recommendation

For the first web proof of concept, evaluate the browser-managed Web Speech adapter only where its external processing is clearly disclosed and browser support is confirmed, alongside the one sherpa-onnx offline model. Separately investigate whether ForgeX Digital already has suitable infrastructure to self-host an open-source online engine at zero incremental cost. Until that exists, do not promise a universally available online transcription service. If no eligible free online route is available, the app must continue to offer offline dictation rather than silently use a paid service.

**Decision status:** One offline model only and a strict no-paid production policy are owner-approved. sherpa-onnx Zipformer int8 is the recommended first offline model candidate, pending Nigerian-English/device benchmark. No online provider or hosting infrastructure has been selected or integrated.


## Owner decision update — device recognition is the default; offline model is optional (2026-12-13)

This section supersedes earlier proposals that made the downloaded offline model the default route or offered a second offline-model fallback.

### Recognition choices and default

- **Default route:** use the speech-recognition service already provided by the user's device/operating system where available. The user should be able to press the microphone and use this without first downloading a separate Daily Nova model.
- On native mobile builds, use the existing Capacitor speech-recognition integration to request the platform's recognition service.
- On web builds, use the browser's available Web Speech recognition implementation where supported. Explain that browser-managed recognition may process audio remotely; do not describe it as guaranteed offline or assume it is always the same as native phone recognition.
- **Optional alternative:** offer one separate Daily Nova offline model as an optional download. It must not download automatically at installation or without user approval. When the user chooses Download, show the size and connection/storage implications; after approval the download may proceed automatically, be cached, versioned, integrity-checked, resumable, and removable.
- If the user declines or skips the offline model, explicitly tell them they can continue using the device/browser speech-recognition service. Do not imply they have lost voice transcription.
- If the device/browser recognition service is unavailable, explain that clearly and offer the optional offline model if the platform supports it. Never silently send audio to a different online provider.
- The one offline model remains a candidate pending device and Nigerian-English benchmarking. It is not yet selected for production or integrated.

### Important platform/privacy distinction

"Device speech recognition" does not necessarily mean "offline recognition." Android/iOS operating systems and browsers may use an on-device language pack or a remote vendor service depending on platform, installed language data, settings, and browser implementation. Daily Nova must not promise that the default device route is offline. Before starting recognition, disclose when the selected route may send audio off-device and identify the service as clearly as the platform allows. Microphone activation remains user-initiated.

### Future ForgeX speech-model research — separate from app transcription

The owner is exploring whether ForgeX Digital could eventually develop or adapt its own speech-recognition model. This is a distinct research programme, not a feature that should be implemented as part of the current Stage 5 fixes.

- An open-source pretrained speech model can be a starting point for fine-tuning or adaptation, subject to its licence, training requirements and dataset rights. A model does not improve merely because people use it; improvement requires curated, representative, correctly labelled speech data and repeated evaluation.
- Do not use Diary, Journal, Notes, Tasks, Habits, or other personal app content as training data. Do not silently collect audio or transcripts.
- The existing speech-correction feature is a **personal, local correction mechanism**, not a central training dataset. It can inspire a separate opt-in contribution workflow, but personal correction pairs can themselves contain sensitive information.
- If a future research programme accepts contributions, use a separate, explicit, revocable opt-in. Explain exactly what is contributed, allow text-only correction contributions separately from audio donations, and never include Diary/Journal/Notes content. Review, minimise and de-identify contributions where possible; reject sensitive or identifying samples. Do not make participation a condition of using voice input.
- Prefer licensed public datasets, synthetic test utterances, and separately recruited volunteer samples for initial model research. Confirm consent, licences, data retention, deletion and contributor eligibility before training.
- A trained model can be distributed as an optional on-device model or deployed behind an online inference API. If deployed online, it still needs hosting/compute, bandwidth, security and maintenance; training the model does not eliminate those requirements. Hosting/provider and cost decisions remain unapproved.
- No training pipeline, dataset collection, user contribution system, model fine-tuning, online server or new provider is authorised by this research discussion.

### Stage 5 boundary

Do not delay the approved Stage 5 bug fixes while researching a future ForgeX speech model. The current task is to preserve and test the existing device/browser recognition path, keep the optional offline-model architecture documented, and avoid introducing unapproved audio collection or cloud processing.
 
## Owner decision update — permission transparency, removable offline model, and no user-data training (2026-12-13)

The owner confirmed the following requirements for speech recognition and, more broadly, every Daily Nova feature that needs access to a protected device capability.

### Permissions and user authorisation

- Explain why access is needed before asking the user to grant it, where the platform permits.
- Request microphone permission before voice capture. Request notification permission when required for notification functionality. Use the operating system's supported biometric/fingerprint authentication flow and any required authorisation for protected capabilities.
- Do not invent a separate permission prompt where the operating system uses a system-mediated authentication prompt. Follow the actual Android, iOS, or browser permission model.
- Ask only when the capability is relevant to a user-initiated feature; do not activate a microphone or other sensor silently.
- If permission is denied or unavailable, explain what will not work and offer an alternative where practical. Keep unrelated app features usable and do not pressure the user to grant access.
- Apply this same transparent, purpose-limited approach to all future sensitive permissions, not only the examples listed here.

### Optional offline model: removal must be clear

Before the optional offline model is downloaded, disclose its size, storage needs, network/data use and optional status. Tell users that they may remove it at any time, even after downloading it, to free storage. Removing the model must not uninstall Daily Nova or remove personal app data. Daily Nova remains usable and can continue using device/OS or browser recognition where supported. Only the offline recognition capability that depends on the removed model becomes unavailable until it is downloaded again. Do not automatically redownload a model the user removed.

### No training on users' personal information

Daily Nova and ForgeX must not use users' personal content or voice data to train a shared speech-recognition model. This includes Notes, Diary, Journal, Tasks, Habits, recordings, transcripts, personal speech corrections, and other app content. Do not silently collect or repurpose this data. Personal speech corrections remain local to that user's app and are not a shared training dataset. No contribution programme or training opt-in is planned under this decision.

### Open-source models for a possible online service

ForgeX may research open-source pretrained speech-recognition models for possible online inference or future adaptation. Before use, verify the exact code and model-weight licences, commercial-use permissions, attribution/share-alike requirements, model provenance, and dataset/training restrictions. Benchmark Nigerian-English accuracy and assess latency, reliability, privacy, hosting/infrastructure cost, and ongoing maintenance. An open-source model may avoid a proprietary model/API licence fee, but it does not make servers, bandwidth, operations, or support free.

**Status:** This is a product policy and research direction only. No online model, provider, hosting service, training pipeline, or integration has been selected or approved. The existing default device/browser recognition route and optional single offline-model plan remain unchanged.



## Implementation update — disclosure and locale handling (2026-12-14)

- Daily Nova now shows a first-use disclosure before starting native or browser speech recognition and before the platform microphone permission request. It explains that the device/browser recognition provider may process audio off-device depending on provider and settings, may require internet, and is not operated by Daily Nova.
- Only an explicit acceptance is remembered, in app-local storage. Declining prevents recognition from starting. If storage cannot be accessed, the app asks again rather than assuming consent.
- The shared recognition hook uses the device/browser locale instead of hard-coding `en-US`. Examples such as `en-NG`, `fr-CA`, and `yo-NG` are preserved as valid locales; invalid or absent locale falls back to `en-US`.
- The default route is still native/device recognition on native platforms and browser Web Speech where supported. There is no silent fallback between recognition providers.
- Tests cover first-use disclosure, remembered acceptance, declined consent, storage failure, and locale selection.
- This disclosure uses a platform confirmation prompt as an interim shared implementation. A dedicated in-app accessible disclosure UI may be considered during Stage 7 design review; do not remove the disclosure.
- No offline recognition model was selected or integrated. Whisper Tiny Multilingual remains an evaluation candidate only. FSIE remains separate from all recognition providers.


## Correction-learning safeguard update (2026-12-14)

A conservative learning gate now limits automatic correction learning to a single speech segment in an editor that was empty before recognition, with the saved text retaining the same word count as the transcript. This avoids using pre-existing editor content, repeated dictation sessions, or obvious appended text as evidence for a correction. It is a risk reduction, not a complete editor-range solution: equal-word-count manual edits may still be ambiguous. Exact inserted-range tracking remains an open improvement. Regression tests cover the gate.


## Correction-learning and punctuation update — verified (2026-12-14)

- The learning gate now requires an initially empty editor, exactly one dictated segment, unchanged total word count, at least one stable word anchor between transcript and saved text, and at least one local correction run. A same-length full rewrite with no shared words is rejected.
- This remains intentionally conservative. The hook still does not receive exact editor selection/insertion-range metadata, so exact inserted-range attribution remains open; do not describe the safeguard as perfect.
- The speech formatter now treats “period” contextually: it converts clear sentence-boundary commands but preserves common noun/time-period uses. Regression tests cover both cases and transition words.
- Latest full CI on the Stage 5 working branch passed 127 tests across 16 files, FSIE build, ESLint (0 errors, 12 Fast Refresh warnings), and production web build. No recognition provider or offline model was changed or added.


## Stage 5A implementation repair — 2026-12-19

The Stage 5A voice/speech implementation was reopened for a focused repair before manual acceptance testing. The following changes are now implemented on `setup/development-workspaces`:

- `packages/fsie/src/index.ts` is the single production formatter. It now uses context-aware spoken punctuation conversion, preserving ordinary word uses unless the surrounding words form a clear formatting command. The app-level `formatVoiceText` export delegates to FSIE rather than maintaining a separate implementation.
- `src/lib/speech-insertion.ts` now builds an insertion result with exact inserted-text boundaries and can extract only that region from the final editor value. It refuses correction learning when the text outside the captured insertion region has changed.
- The recognition hook stores the processed dictated segment together with its insertion boundaries. Learning still requires one segment, equal word counts, a stable unchanged-word anchor and a local correction; appended manual text and unrelated editor changes are not treated as corrections.
- Native recognition waits for the plugin's final partial result/stopped event before finalizing, with a bounded timeout fallback. Listener cleanup and start/permission error-state reset are handled.
- Browser recognition finalizes on automatic end as well as user stop, handles no-speech/audio-capture/network errors, and releases the UI/recording state rather than leaving a stuck listening indicator.
- Quick Capture uses the same captured caret/selection insertion helper as Notes, Diary, Journal and Habits.
- The published privacy policy now distinguishes provider-managed audio processing from Daily Nova's local text formatting/correction dictionary. Personal corrections are not sent to Daily Nova servers and are not used to train a shared model.

The older 2026-12-14 notes above accurately describe the implementation at that time; their statement that exact inserted-range tracking remained open is superseded by this update.

Automated checks on code commit `683eda0dab3d707c118bbbed76659291a3c15a69`: full CI push run `50487402946` passed, including browser smoke tests, unit tests, FSIE package build, ESLint and web build; Web CI PR run `50487406814` passed; Cloudflare preview run `50487402969` passed. Full CI PR run `50487406810` had all job steps pass at the time of documentation; its final run state was still being finalized.

This does not prove microphone quality or native device behaviour. Physical Android permission, actual dictation, provider availability, Nigerian-English accuracy and save/reopen workflows remain for user-led Stage 5A acceptance. NDD `VOI-001`–`VOI-049` have not been changed or activated. Do not update the NDD catalogue until Stage 5A acceptance results have been reviewed with the user.
