# Daily Nova — ChatGPT Working-Branch Project Status and Handover Log

> **Purpose:** This is the central handover record for Daily Nova work carried out by ChatGPT and decisions agreed with the project owner. Update it after each meaningful work session so a new chat can continue without asking the owner to repeat established information.
>
> **Last updated:** 2026-12-14
> **Record owner:** ChatGPT only
> **Dedicated branch:** `setup/development-workspaces`
> **File:** `docs/CHATGPT-setup-development-workspaces-PROJECT-STATUS.md`
> **Audience:** Any ChatGPT conversation or other AI assistant continuing this project; read this file before making assumptions.
> **Status rule:** Record only verified work as completed. Mark assumptions and owner-reported status clearly.
>
> **Newer handover (2026-12-30):** Read "Claude session handover" at the end of this file first. It supersedes the older "Current activity" and "Current scope" lines below.

---

## 1. Current project position

- **App development stage:** Stage 5, as reported by the project owner. Do not confuse the app's own stages with ChatGPT's separate development plan.
- **App Stage 5 context:** The existing repository roadmap refers to Phase 5 reminder work, including reminder dashboard categories, pause/resume controls, and native-device verification. Confirm the exact current completion state during the audit; do not assume every checklist item is complete.
- **ChatGPT development plan:** Stages 0–4 completed; Stage 5 (Fix Existing Problems) is underway.
- **Current activity:** Stage 5 implementation remains in progress on `setup/development-workspaces`. Latest verified commit `d9690cd6238bab82b03129faee73f29c7d3ab77c` passed CI run `49194903108`: 119 tests across 15 files (0 failures), standalone FSIE build, ESLint (0 errors, 12 React Fast Refresh warnings), and production web build. Cloudflare preview run `49194903095` also completed successfully. Latest production-only npm audit still reports 11 findings (4 critical, 7 high), including affected Capacitor Android/iOS packages and transitive dependencies; full dependency remediation is not complete. Browser acceptance and native-device verification remain deferred.
- **Current scope:** Web app only. Android APK builds, Android/iOS packaging, and mobile releases are deferred until the web app is complete and the owner reopens that scope.
- **No production changes:** Do not merge to or directly modify `main` without the owner's explicit approval.

## 2. Branch ownership and collaboration

| Branch | Owner / purpose | Rules |
|---|---|---|
| `main` | Production / shared baseline | No direct development commits. Merge only after review, testing, agreement, and explicit owner approval. |
| `setup/development-workspaces` | ChatGPT work | ChatGPT works only here. Cloudflare Pages preview is ChatGPT's preview route, subject to configuration verification. |
| `lovable/nova-development` | Lovable work | Lovable works only here and uses Lovable's own Web Preview. ChatGPT must not make commits to this branch. |

- Both development branches remain independent until a later comparison and integration review.
- Do not rename `lovable/nova-development`; the owner confirmed this exact name is intentional.
- Do not reset, force-push, rebase, merge, or overwrite branch history without inspection and explicit owner approval.
- At the integration stage, compare both branches, identify changes and conflicts, agree on the final implementation, test it, and obtain approval before merging.

## 3. ChatGPT's development plan

### Stage 0 — Project Status and Documentation Check
**Current status: Completed (2026-12-12)**

- Confirm the app's own current stage and distinguish it from ChatGPT's stages.
- Review the latest GitHub branches, project documents, and recorded decisions.
- Record completed work, open work, and known limitations.
- Confirm branch ownership and current scope before changing code.
- Do not change production or Lovable's branch.

### Stage 1 — Complete App Audit
**Status: Completed at source/documentation review level (2026-12-12). Runtime/browser verification remains outstanding and is clearly listed below.**

Review the app's screens, features, code structure, interactions, responsive layouts, bugs, incomplete work, privacy, security, performance, storage, and offline/error behaviour. Verify findings where possible; clearly label anything that cannot be tested.

### Stage 2 — Audit Findings and Recommendations
**Status: Completed (2026-12-13).**

Review all audit findings comprehensively, not limited by small batches or time. For each finding explain: what was discovered, current behaviour, why it matters, recommended solution, additional improvement ideas, and any decision/clarification needed from the owner. Also proactively identify worthwhile improvements, unnecessary or redundant functionality, obsolete code, and misaligned features. Classify items as Essential, Recommended, Optional, Remove, or Investigate. Keep the discussion beginner-friendly and collaborative. Do not implement code changes until the owner has reviewed and agreed on the direction. Record every meaningful owner decision in this handover file.

### Stage 3 — Planning and Prioritisation
**Status: Completed (2026-12-13).**

Create an agreed, ordered work plan. Do not begin significant implementation before the owner has reviewed the audit and recommendations.

### Stage 4 — Development and Testing Foundation
**Status: Completed (2026-12-13).**

Establish an appropriate repeatable testing approach and automated checks before feature fixes. ChatGPT's use of TDD, BDD, and CDD is an internal working approach; do not impose these as extra process instructions on Lovable.

### Stage 5 — Fix Existing Problems
**Status: Engineering scope closed (2026-12-14); release/browser acceptance remains separate and incomplete.**

Fix agreed bugs and reliability, data, privacy/security, and performance problems while preserving working features and existing user data.

### Stage 6 — Feature Improvement and Completion
**Status: Not started**

Review and improve app features individually, based on the agreed priorities.

### Stage 7 — Design and User Experience
**Status: Not started**

Review consistency, navigation, responsive layouts, accessibility, readability, and interactions.

### Stage 8 — Full Application Testing
**Status: Not started**

Test feature integration, offline behaviour, errors, persistence, navigation, performance, screen sizes, and regression cases. Do not claim a test passed unless it was actually run.

### Stage 9 — Final Review and Approval
**Status: Not started**

Report completed work, test results, remaining issues, and limitations. The owner reviews and approves.

### Stage 10 — Production Preparation
**Status: Not started**

Compare the two development branches, review conflicts, agree on the final implementation, and merge only after testing and explicit owner approval.

## 4. Developer Self-Diagnostics timing

The owner explicitly corrected the timing: **do not raise or perform Developer Self-Diagnostics immediately after Stage 1.** Defer it until the app updates are complete and the project reaches ChatGPT Stage 8 (Full Application Testing). The owner will explain the intended requirements at that point. Do not invent requirements, perform an early diagnostic, or interrupt earlier stages with this topic.

## 5. Established product and technical context

- Daily Nova is a privacy-conscious, offline-first personal productivity app.
- Core personal content is intended to remain local by default; no account is required for the main personal features.
- Main areas include Dashboard, Notes, Diary, Journal, Tasks/Reminders, Habits, Quotes, Timeline, Settings, voice input/formatting, app lock, and data backup/export.
- The product uses local storage and IndexedDB; some optional services/features may use internet access (for example advertising, online speech recognition, quote retrieval, and feedback).
- The visual direction is a dark interface with neon pink/cyan/violet accents and glow/glass styling.
- The repository uses React, Vite, TypeScript, Tailwind, and Capacitor.
- Preserve existing working behaviour and data formats. Prefer safe, additive changes over unnecessary rewrites.
- Explain technical terms and decisions in beginner-friendly, plain English.
- Recommend important changes before implementing them. Test work rather than merely saying it works.

## 6. Existing repository documentation reviewed

The following files were found in the ChatGPT working branch:

- `roadmap.md` — existing app task/feature checklist. It is a useful app backlog, but it is not a session-by-session ChatGPT handover log.
- `README.md` — older feature overview and Lovable setup instructions; it is not a reliable current progress record.
- `AGENTS.md` — architecture rules for the codebase, not a project progress log.
- `.lovable/north-star/north-star.md` — Lovable product north-star/metric, not a shared development history.
- `.lovable/plan/dailynova-bug-fixes-and-requested-features-2026-10-04.md` — a dated Lovable task plan, not a live cross-session status record.
- `.lovable/memory/features/native-feedback-form.md` — a Lovable feature memory. Preserve it; do not treat it as the overall project tracker.
- `.github/workflows/ci.yml` — CI workflow, not a progress log.

The repository file tree was inspected. The documentation candidates above were read. This does not mean every source-code file has been fully audited; that work belongs to ChatGPT Stage 1.

**Decision:** Keep `roadmap.md` for the app's task backlog. Use this file, `docs/CHATGPT-setup-development-workspaces-PROJECT-STATUS.md`, as ChatGPT's dedicated project-status and handover record. Do not replace or delete the existing roadmap or Lovable memory files.

## 7. Preliminary audit notes — not yet re-verified in this session

Earlier project review notes identified items to examine during Stage 1. Treat these as leads, not confirmed current defects:

- Existing unit tests may not be included in the CI workflow; inspect the current package scripts and workflow.
- Browser reminder scheduling may differ from native Android reminder behaviour; verify expected web behaviour and browser limitations.
- The clear-all-data flow may not remove all IndexedDB content and may clear more localStorage data than intended; inspect carefully.
- Privacy policy copies may differ; compare the in-app and standalone policy sources.
- Storage parsing and recovery may need stronger handling for malformed or unexpected saved data.
- Review app-lock protections, data export handling, third-party service disclosures, and deletion coverage.
- Review loading, empty, and error states; accessibility and keyboard navigation; mobile/desktop layouts; and app metadata.
- A previous attempt to install dependencies in the tool environment timed out, so a successful build/test result was not established then. Re-run checks in a suitable environment before drawing conclusions.


## 8. ChatGPT Stage 1 audit — 2026-12-12

**Audit coverage:** Reviewed the current ChatGPT branch's full tracked-file tree (260 files), package configuration, route setup, primary feature pages, shared storage, reminder/notification logic, data export, app lock, voice recognition, Quick Capture, tags, timeline, quotes, feedback, privacy policy sources, CI workflow, selected native integration files, and the supplied product blueprint and strategic roadmap. This was a source/documentation audit, not a live browser or device test.

### Confirmed strengths
- Core content modules (Notes, Tasks, Habits, Diary, Journal) use local device storage by default; the privacy policy describes the local-first model and the exceptions.
- Main feature routes exist for Dashboard, Notes, Tasks, Habits, Diary, Journal, Timeline, Quotes, Tags, Settings, Feedback, and Privacy Policy.
- Secondary pages are lazy-loaded in `App.tsx`, while Dashboard is loaded directly.
- PIN storage uses salted PBKDF2-SHA256 with 600,000 iterations; biometric verification is delegated to a native plugin. The privacy policy correctly warns that the app lock is not encryption.
- Quick Capture's classification runs locally using rules and learned corrections; it does not send captured content to a cloud classifier.
- Habit Recently Deleted/restore, shared quote state, reminder bucketing, rich-text helpers, and speech formatting have unit-test files.
- A privacy policy is present in the in-app text source and standalone HTML export; current policy wording broadly matches the implemented hosted feedback flow.

### Confirmed issues / gaps to address in Stage 2
1. **Clear-all-data does not clear all app data (high).** `Settings.tsx` calls `localStorage.clear()` but does not delete the IndexedDB databases used by reminder images and speech corrections, clear the native widget Preferences snapshot, or cancel pending/delivered native notifications. The UI then says all app data has been deleted. It also clears all localStorage entries for the origin, not just Daily Nova keys.
2. **Core storage can fail on malformed saved data (high).** `storage.get()` calls `JSON.parse` without error handling or checking that the result is the expected array shape. A malformed key can break a feature or startup path. `storage.set()` also does not handle storage quota/write failures. `DailyReset.tsx` separately parses saved JSON without a try/catch.
3. **Browser reminders are not implemented (high for web scope).** `notifications.ts` returns immediately when `Capacitor.isNativePlatform()` is false. The reminder overlay in `App.tsx` is activated by native notification events. Therefore web builds do not schedule browser notifications or deliver Strong alarm notifications when the page is not active. The web geofence fallback polls only while the page is running; it is not a background service.
4. **Minute picker does not meet the blueprint (medium).** `AmPmTimePicker.tsx` offers only 00, 05, 10 … 55, not every minute. This contradicts the blueprint's minute-by-minute time selection requirement and remains on the repository roadmap.
5. **Full backup is incomplete (high).** `Settings.tsx` exports notes, diary entries, journal entries, habits, and tasks only. It omits tags, reminder-image IndexedDB records, speech correction data, Quick Capture learning data, quote state, and other app preferences. No user-facing import/restore flow was found in Settings. This does not yet meet a complete app backup expectation.
6. **PDF/text export is not reliable for full backups (medium/high).** `data-export.ts` uses JSON text for an object export in both PDF and text formats. Its PDF builder produces one page and silently truncates after 46 lines. Longer content can therefore be cut off; Unicode rendering is also not guaranteed by the built-in Helvetica font.
7. **PIN lock is a convenience gate, not strong private-data protection (medium).** PIN verifier hashing is substantially better than plaintext, but the PIN is only four digits, there is no visible failed-attempt throttling/lockout in `LockScreen.tsx`, and content remains readable in browser storage by someone with device/browser access. Diary and Journal are PIN-gated when configured but are not encrypted at rest. This is consistent with the policy disclaimer, but product wording must not imply vault-grade security.
8. **Feedback instructions are inconsistent (medium).** Current code sends feedback to the Supabase `feedback` table and keeps a local retry queue/log. The privacy policy describes hosted feedback and possible local queued copies. However, `.lovable/memory/features/native-feedback-form.md` says feedback opens an email app via mailto and must never be saved locally. That memory is stale or conflicts with current implementation and needs owner/Lovable clarification before anyone follows it.
9. **Feedback endpoint can receive anonymous submissions (review).** The migration grants `INSERT` to `anon` and `authenticated` with an always-true insert policy. The schema limits message length to 5,000 characters, but no rate limiting or anti-spam control is visible in the checked migration. Review abuse protection and retention.
10. **Tags currently cover only Notes, Tasks, and Habits (medium).** `Tags.tsx` counts and filters those three item types, not Diary or Journal. Removing a tag removes it from the tag-name list but does not clear matching `category` values on content; the tag can be re-discovered and re-added on the next load. No confirmation is shown for tag removal.
11. **Timeline habit actions can drift from the habit tracker (medium).** `Timeline.tsx` changes a habit streak by +1/-1 directly instead of using the same streak calculation as the Habits page. Its task completion action updates local task data but does not visibly reschedule/cancel task notifications or sync the home-screen widget.
12. **Dashboard's “Next Task” is not sorted by due time (medium).** It displays the first incomplete task in storage order rather than selecting the earliest upcoming due task.
13. **Accessibility focus indication is suppressed globally (medium).** `src/index.css` removes outlines and shadows for buttons, links, role=button elements, inputs, and textareas, including focus-visible states. Keyboard users may not be able to see which control has focus. Navigation's More control also lacks an explicit expanded-state label.
14. **Obsolete Premium code is present (not an approved product feature).** The owner has clarified that Daily Nova has no Premium plan, subscription, or paid upgrade. The repository contains an unwanted Premium component; inspect references before removing it. `Premium.tsx` advertises a $9.99/month plan, cloud sync, and ad removal, but its Upgrade button has no purchase action. This conflicts with the current product direction recorded in project context (no subscription / no paid-upgrade pressure); confirm whether the route should be removed, hidden, or redesigned before changing it.
15. **Quick Capture is rules-based, not an AI model (expectation clarity).** The current implementation uses regular expressions and locally learned keyword/phrase weights. It is offline and useful, but the strategic roadmap's “AI-detected” / “Offline AI” wording should not be treated as evidence that an AI model is implemented.
16. **Product-spec gaps need owner confirmation.** The blueprint describes Diary mood tracking and the strategic roadmap describes an AI assistant, on-device AI, native biometric parity, E2EE vaults, SQLite/CRDT sync, and other future capabilities. The current checked implementation does not establish those as completed features. Treat the strategic roadmap's Phase 1–3 items as future vision, not current behaviour, unless the owner confirms otherwise.
17. **Release metadata is not fully branded (low/medium).** `index.html` still points Open Graph/Twitter images to a Lovable-hosted image and sets Twitter site to `@Lovable`. `package.json` retains the generic Vite scaffold package name and version `0.0.0`, while Android Gradle metadata says version `1.2.0`. Review before release.

### Test and verification status
- Seven unit-test files are present and import `bun:test`.
- `package.json` has no test script and the checked GitHub Actions workflow installs Node 22, runs ESLint and `npm run build`, but does not install Bun or run those tests.
- No successful build, lint, unit-test, interactive browser, accessibility, or native-device run was performed as part of this audit. Do not report these as passing.
- The source tree includes Android native code and patch scripts, but Android/APK/device verification is outside the current web-only scope and remains deferred.
- Static review cannot prove the exact visual layout, touch behaviour, ad presentation, browser notification behaviour, or native alarm delivery. These require a live preview/device in later testing.

### Documentation conflicts / age
- The supplied Blueprint identifies itself as v1.1.0 with v1.2.0 in development and contains an older bug tracker. The current repository has later feature code and a roadmap checklist; reconcile old blueprint bugs against current code rather than assuming every old bug still exists.
- The supplied strategic roadmap describes a v1.0.0 ecosystem and a future strategic path. It contains aspirational capabilities that are not verified in the current code.
- The repository's `roadmap.md` remains the live app backlog reference, but it has duplicate/overlapping open items and does not clearly mark every item as completed or tested.

### Stage 1 conclusion
The audit found several concrete data-management, web-reminder, export, test-automation, accessibility, and documentation issues. No source code or product behaviour was changed. Stage 1 is complete as a static/source audit; runtime verification is still outstanding and must be planned transparently in later testing.

**Next:** Stage 2 — present these findings in beginner-friendly language, explain impact and priority, and separate necessary fixes from optional improvements. Do not implement fixes until the owner reviews and agrees.

## 9. Session update log

### 2026-12-12 — Handover record established
- Confirmed the repository is `Samuel2008-lang/daily-nova-glow`.
- Confirmed branches: `main`, `setup/development-workspaces`, and `lovable/nova-development`.
- Confirmed `setup/development-workspaces` is ChatGPT's branch and `lovable/nova-development` is Lovable's branch.
- Reviewed the full tracked file tree and the existing project-documentation candidates listed above.
- Found no single existing file that serves as a current, shared ChatGPT/Lovable session-by-session handover record.
- Chose this file as the central ChatGPT status and handover record; retained the existing `roadmap.md` for app backlog items.
- Recorded the app's current Stage 5 position as owner-reported; exact completion details still need verification.
- Recorded the ChatGPT Stage 0–10 plan and the Developer Self-Diagnostics reminder after ChatGPT Stage 1.
- No app code changed. No commits were made to `main` or Lovable's branch.

---

### 2026-12-12 — Dedicated ChatGPT file naming and handover requirement
- Renamed the central record to `docs/CHATGPT-setup-development-workspaces-PROJECT-STATUS.md` to identify it clearly as ChatGPT's own log for its dedicated branch.
- Removed the previous generic `docs/PROJECT_STATUS.md` after creating and verifying the dedicated replacement.
- Owner's requirement: keep this record current whenever a message changes project facts, decisions, stage status, requirements, scope, priorities, or next steps. Do not create unnecessary commits for ordinary conversation that changes no project information.
- The file is intended as a portable handover for another ChatGPT conversation or another AI assistant. It should explain the project sufficiently for a new assistant to continue without asking the owner to restate established context.
- At the start of a new AI session, the assistant should read this file and relevant linked project documents, check the live branch state, and distinguish verified facts from owner-reported status and historical notes.
- This file is the durable GitHub record; it does not automatically synchronize into other AI products or guarantee that another assistant will read it. The owner may need to provide the GitHub link or connect the repository in that product.

## 10. How to update this file

At the end of each meaningful Daily Nova work session:

1. Update the current app stage and ChatGPT stage separately.
2. Record what was inspected, changed, tested, and actually verified.
3. Record decisions made by the owner and any changes to scope.
4. List unfinished tasks, blockers, and the next agreed step.
5. Add a dated entry to the session log.
6. Commit updates only to ChatGPT's `setup/development-workspaces` branch unless the owner explicitly approves a different action.

When starting a new Daily Nova chat, read this file first and continue from its latest verified status. If GitHub cannot be reached, say so and do not pretend the record was updated.

### 2026-12-12 — ChatGPT Stage 1 source audit completed
- Completed a source/documentation audit of the ChatGPT working branch and the supplied Blueprint, Strategic Product Roadmap PDF, and privacy policy.
- Reviewed core routes and features, shared storage, reminder scheduling, data export, app lock, speech recognition, Quick Capture, tags, timeline, quotes, feedback, privacy sources, CI, and selected native integration code.
- Recorded confirmed findings, strengths, documentation conflicts, and verification limits in the Stage 1 audit section above.
- Confirmed seven Bun unit-test files exist, but the package scripts and CI do not run them.
- Confirmed web reminder scheduling is currently a no-op outside native platforms.
- Confirmed clear-all-data does not cover all storage layers and does not cancel scheduled native reminders.
- No code fixes or app behaviour changes were made. No build, lint, test, browser, or device run is claimed as passed.
- ChatGPT Stage 0 is complete. ChatGPT Stage 1 is complete at source-review level. ChatGPT Stage 2 is next.
- Developer Self-Diagnostics is deferred until implementation work is complete and the project reaches the testing stage; it is not a post-Stage-1 checkpoint.


### 2026-12-12 — Product scope correction
- Owner clarified Daily Nova has no Premium plan, subscription, paid upgrade, cloud-sync offering, or general online platform. The intended external-service scope is limited to online quote retrieval and advertisements.
- The repository's `Premium.tsx` is an unwanted/obsolete code artifact, not an approved product feature. Before removing it, inspect whether any route or navigation item still references it. Do not describe Premium as part of Daily Nova.
- Privacy-policy/code references to hosted feedback and online speech recognition need checking against the owner's intended online-service scope; do not assume they are approved features.
- Developer Self-Diagnostics is deferred until implementation work is complete and the app reaches the testing stage. It is not a post-Stage-1 checkpoint.
- No application code changed in this update.


---

### 2026-12-13 — Stage 2 collaboration approach and confirmed data-management decisions

**Stage status:** ChatGPT Stage 0 completed; Stage 1 completed at source/documentation review level; Stage 2 in progress. No application code has been changed as part of Stage 2 so far.

**Owner's preferred review approach**
- Review all remaining Stage 1 findings comprehensively; batching is not required for time reasons. The assistant may still organise the review clearly, but should not withhold the full review merely to split it into small batches.
- For every finding, explain: (1) what was discovered, (2) current behaviour, (3) why it matters, (4) recommended solution, and (5) any decision or clarification needed.
- The assistant should also proactively contribute improvement ideas, and identify unnecessary, redundant, obsolete, conflicting, or product-misaligned functionality that may be worth removing or simplifying.
- Classify proposals as Essential, Recommended, Optional, Remove, or Investigate. Explain trade-offs and ask the owner before making uncertain product decisions.
- Keep explanations beginner-friendly. Do not implement code changes until the owner has reviewed and agreed on the direction.
- Continue recording meaningful decisions and scope changes in this GitHub handover file so a new chat/AI can resume accurately.

**Confirmed decisions — Clear All Data**
- Clear All Data should remove all Daily Nova user data from the current installation while keeping the app installed and usable as a fresh installation.
- Scope includes Daily Nova-owned local content and settings, learned speech corrections, Quick Capture learning, tags, preferences, reminder data/images, widget data, and Daily Nova notifications (cancel pending and clear delivered notifications where supported).
- It must not delete exported backup files that the user has saved outside the app.
- Provide a clear confirmation step to prevent accidental deletion.
- Clear only Daily Nova-owned storage; do not indiscriminately clear unrelated data belonging to other apps sharing the same origin.
- Handle partial failures safely and do not claim all data was deleted if some cleanup operation failed.

**Confirmed decisions — Full Backup and Restore**
- The owner approved a full backup and restore capability covering all supported personal content and relevant settings, not only the current limited set of exported records.
- Restore should **merge** backup data with existing on-device data rather than replacing everything by default.
- The merge must avoid unnecessary duplicate records, preserve relationships between records (for example tags and associated content), and provide a preview/summary of what will be imported.
- Where an existing record and a backup record have the same ID but different content, **let the user decide** which version to keep. Present the conflicting versions clearly; do not silently overwrite or discard either one.
- Backup format should be versioned and imported data validated before it is committed. Define merge and conflict rules before implementation.
- A smaller selective export may remain as a separate feature if it has a clear purpose; this is not yet decided.

**Confirmed direction — Corrupted/unreadable stored data**
- The owner agreed that Daily Nova should notify the user when saved data is detected as corrupted or unreadable.
- Notifications should use plain language and, where possible, identify which information may be affected and whether recovery was possible.
- Avoid crashing or breaking the whole app because one record cannot be read.
- Preserve the original data wherever possible and do not silently delete, reset, or overwrite potentially recoverable information.
- Safe recovery can be attempted where appropriate, but user-facing notification is the agreed minimum behaviour. Detailed recovery UX remains open for later planning.

**Next work**
- Continue Stage 2 review across all remaining audit findings and additional product-quality opportunities, including reminders/scheduling, exports, PIN/privacy, feedback and external-service scope, tags, Timeline, Dashboard, accessibility, obsolete code, branding, performance, and maintainability.
- No implementation until Stage 2 recommendations are reviewed and Stage 3 planning is agreed.


### 2026-12-13 — Stage 2 owner decisions: reminders, privacy, organisation, and improvements

**Confirmed owner decisions**
- **Web reminders:** Keep reminders native-only. Do not add browser/web reminder scheduling. The earlier audit item about missing web reminders is therefore not a defect to fix for the current product scope; ensure the web UI communicates the limitation clearly if relevant.
- **Time picker:** Support every minute (00–59), rather than five-minute increments.
- **Hosted feedback:** Remove hosted feedback submission. The owner selected removal; investigate and remove the hosted feedback implementation, Supabase endpoint/table/policies or related dependencies only after checking whether anything else relies on them. Decide on a simple email contact alternative as part of implementation planning; do not retain local feedback queues if they exist solely for the removed hosted service without explicit purpose.
- **Online speech recognition:** Investigate first. No approval yet to remove or retain it. Inspect exact providers, data flow, triggers, fallback behaviour, and privacy disclosures; then present options to the owner.
- **Tags coverage:** Investigate first. No approval yet to extend tags to Diary and Journal or keep current coverage. Inspect the existing tag/category model and implications before recommending.
- **App lock:** Owner approved improvements to PIN protection and consideration of stronger local encryption as a separate future project. Preserve the distinction between app lock and encryption; do not imply content is encrypted at rest unless implemented and verified.
- **Premium code:** Owner approved removing obsolete Premium UI and related unused code after checking dependencies/references. This is not an approved product feature.
- **Unified search:** Owner approved a shared search experience across the main content sections. Exact scope, filters, indexing approach and privacy/offline behaviour remain to be planned.
- **Web scope remains web app only for current development; native/APK work remains deferred.** The decision to keep reminders native-only is a product behaviour constraint and does not reopen native packaging work.

**Still undecided — Backup and readable exports**
- Owner has not decided whether to keep full structured backups separate from readable PDF/TXT exports.
- Existing confirmed requirement remains: full backup/restore should merge with existing data, preview the import, preserve relationships, and let the user resolve same-ID/different-content conflicts.
- Follow up with the owner on whether readable PDF/TXT exports should remain separate user-facing export tools, and what content each should export. Do not treat this question as approval to combine or separate them yet.

**Still undecided — Recently Deleted**
- Owner has not decided whether to create one shared Recently Deleted area across modules or retain feature-specific Recently Deleted behaviour.
- Existing confirmed fact: Habits currently has Recently Deleted/restore. Do not remove or redesign it until the owner decides the desired scope.
- Follow up with the owner on which content types should support recovery and whether deletion should be soft-delete with a retention period.

**Stage 2 items to investigate before asking for final decisions**
- Online speech recognition: inspect actual code/provider and data flow, then present privacy and functionality trade-offs.
- Tags: inspect model, category compatibility, and effects of extending tags to Diary/Journal.
- Hosted feedback removal: map all routes, UI, Supabase usage, retry queues, policy references, and obsolete Lovable memory instructions before proposing the exact removal scope.
- Premium removal: inspect all imports, routes, navigation links, package dependencies and related styling/assets before deleting.
- Unified search: propose a practical scope and design, avoiding unnecessary indexing or duplicated data stores.

**No implementation has been authorised or performed by these decisions alone.** These are product-direction approvals for Stage 3 planning; code changes remain deferred until the agreed plan and implementation stage.


---

### 2026-12-13 — Stage 2 follow-up: owner decisions and AI scope clarification

**Additional confirmed owner decisions**
- **Offline AI:** Daily Nova will not use offline AI models at this time. Do not propose, add, or build on-device/offline AI as part of the current product scope.
- **AI generally:** The owner does not want AI-related functionality right now. AI API usage may be discussed as a possible future direction, but only in a later conversation and only after explicit product approval. Do not assume approval for any AI API integration.
- This applies to Quick Capture direction too: do not turn it into an offline AI feature. Existing local rules/learning can be evaluated as ordinary non-AI logic, and any AI-related roadmap language must be clearly marked as deferred/not approved.
- **Other recommendations:** The owner said the remaining recommendations are acceptable in principle, subject to discussion and prioritisation in Stage 3. This includes the shared storage/data-management architecture, offline-first verification, performance/storage review, accessibility improvements, centralised reminder handling where applicable, and general UX consistency.
- **Unified search:** Approved as a product direction across the main content sections; exact scope and design remain for planning.
- **Premium removal:** Approved. Inspect all references/dependencies before removing obsolete UI and unused related code.
- **App lock:** Approved to improve PIN protection; stronger local encryption may be considered separately, without implying it is already approved for implementation.
- **Hosted feedback:** Approved for removal. Map all code, UI, routes, Supabase usage, retry queues, policy text and dependencies before removing; do not assume an email replacement is final until agreed in planning.
- **Web reminders:** Keep reminders native-only. Do not build browser reminders. Web UI should communicate the limitation if necessary.
- **Time picker:** Allow minute-level selection (00–59).
- **Online speech recognition:** Investigate first; no final retain/remove decision.
- **Tags coverage:** Investigate first; no final decision on extending to Diary and Journal.
- **Backup/readable exports:** Still undecided whether structured full backups and human-readable PDF/TXT exports should be separate features. Full backup/restore requirements already approved remain unchanged.
- **Recently Deleted:** Still undecided whether to create a shared area or retain feature-specific recovery. Existing Habits Recently Deleted/restore must not be removed pending decision.

**Additional product concepts requested for explanation (not approved requirements)**
The owner asked for beginner-friendly explanations and discussion of these roadmap concepts:
1. End-to-end encrypted vaults.
2. SQLite/CRDT-based synchronisation.
3. Native biometric parity.
4. Diary mood tracking.

Do not treat any of these as current implemented features or approved work. Explain trade-offs and how they relate to Daily Nova's current offline-first/no-account/no-cloud-sync direction before asking whether any should be considered for a future roadmap. In particular, SQLite/CRDT synchronisation would imply a multi-device data-sync capability and conflicts with the current no-cloud-sync product scope unless redesigned and explicitly approved.

**No implementation authorised:** These are product-direction decisions and discussion notes for Stage 2/3. No code changes were made.


## Stage 2 — Additional owner decisions (2026-12-13)

The owner confirmed the following decisions after clarification of backup/export, Recently Deleted, and future roadmap concepts:

1. **Backup and human-readable exports are separate features — APPROVED.**
   - Keep structured full backup/restore separate from readable PDF/TXT exports.
   - Backup/restore is for preserving and restoring app data.
   - PDF/TXT exports are for reading, printing, or sharing selected information.
   - Existing full-backup and restore requirements remain in force: versioned format, validation, merge by default, duplicate avoidance, relationship preservation, preview, and user choice when same-ID records differ.

2. **Recently Deleted — Option A: feature-specific recovery areas — APPROVED.**
   - Do not create one central Recently Deleted area.
   - Keep recovery sections separated by feature/module.
   - Notes, Tasks, Diary, and Journal may each have their own Recently Deleted area.
   - Preserve the existing Habits Recently Deleted and restore functionality.
   - Exact retention and permanent-deletion UX can be planned later.

3. **Encryption — future investigation only; implementation NOT APPROVED.**
   - The owner likes the privacy benefit but does not want an encryption system added until there is a proper design and recovery strategy.
   - Desired product experience: simple and transparent; users should not carry the burden of managing complicated encryption keys or technical recovery steps.
   - Desired privacy outcome: protected personal information should not be readable outside the app.
   - Treat “inside the app only” as a product goal requiring technical clarification, not as a proven security guarantee. Investigate an appropriate local-encryption-at-rest design, key protection, backups/restores, recovery, and realistic platform boundaries before proposing implementation.
   - Do not claim encryption can make data inaccessible to every user or process outside the app without a threat model and technical verification.
   - No implementation is authorised.

4. **SQLite/CRDT-based synchronisation — DEFERRED.**
   - Keep Daily Nova's current local-first approach.
   - Do not introduce multi-device synchronisation, CRDTs, or a sync backend at this stage.

5. **Native biometric authentication — PRESERVE; VERIFY WHEN NATIVE WORK RESUMES.**
   - Owner reports biometric authentication works in an APK built from the main branch.
   - Preserve the existing native biometric feature; do not replace it based on the web-only audit.
   - When Capacitor/native mobile work is explicitly reopened, inspect the implementation and test for faults on supported devices/platforms.
   - Web does not need to imitate native biometric authentication. Native verification is deferred while current scope remains web-only.

6. **Diary mood tracking — NOT WANTED / DO NOT ADD.**
   - Owner does not see sufficient value in mood tracking.
   - Do not add mood selection, mood analytics, or related UI to Diary unless the owner revisits this decision.

No code implementation is authorised by these decisions. Stage 2 remains focused on audit findings and recommendations; detailed prioritisation belongs in Stage 3.


## Stage 2 — Final outstanding product decisions (2026-12-13)

The owner has now confirmed the following direction for the remaining findings:

1. **Speech recognition — BOTH offline and online modes are required.**
   - Offline speech recognition is a required capability and must work without an internet connection.
   - Online speech recognition is also required; when the user is online and uses the microphone, Daily Nova should use a dependable, high-quality online recognition option.
   - Reliability and transcription quality are priorities for both modes.
   - Do not select or integrate a provider/engine based on assumption. First investigate and compare suitable options for accuracy, supported languages, platform/browser compatibility, device requirements, privacy/data handling, offline availability, model/package size, licensing, cost, and maintenance.
   - Define clear behaviour for offline/online availability and fallback. Do not silently send audio to an external provider; explain online processing to users and obtain any required permission/consent.
   - This is an explicit, narrow approval to investigate speech-recognition technology, including offline recognition. It does NOT approve an AI assistant, chatbot, generative AI, or other AI features. Quick Capture remains ordinary rules-based logic; no offline AI assistant/model is approved.
   - No implementation or provider choice is authorised yet.

2. **Hosted feedback — REMOVE.**
   - Owner approves removal of hosted feedback and its related implementation.
   - Before removal, map and review UI, routes, Supabase tables/policies, retry queues, local feedback storage/logging, privacy-policy text, dependencies, and references so removal is complete and does not break unrelated functionality.
   - No replacement feedback channel is approved at this time.

3. **PIN protection — IMPROVE.**
   - Owner approves improving PIN protection.
   - Detailed design and prioritisation belong in Stage 3; do not imply that content encryption has been approved.
   - Encryption remains a separate future investigation, pending a sound design and recovery strategy.

4. **Unified search — ADD.**
   - Owner approves a unified search capability.
   - Search scope, matching behaviour, filters, result grouping, privacy/offline behaviour, and UX details should be defined in Stage 3.

5. **Tags in Diary and Journal — DO NOT EXTEND AT THIS TIME.**
   - Tags are not considered essential for Diary and Journal at present.
   - Keep the current tag coverage in Notes, Tasks, and Habits.
   - Revisit only if a clear user need emerges; unified search is a separate approved capability and should not be treated as a reason to add tags to every content type.

These decisions complete the remaining Stage 2 product-direction discussions. No code implementation is authorised by this record.


## Stage 2 — Audit Findings and Recommendations: COMPLETE (2026-12-13)

Stage 2 is formally closed. The source/documentation audit findings have been reviewed, the outstanding product-direction questions have been resolved or explicitly deferred, and the owner-approved decisions are recorded above.

### Stage 2 closure conditions
- Audit findings and verification limitations documented.
- Product scope conflicts and obsolete functionality identified.
- Data management, backup/restore, corruption handling, reminders, tags, feedback, PIN, search, speech recognition, and future roadmap concepts discussed.
- Owner decisions recorded, including items deliberately deferred or not approved.
- No implementation performed or authorised during Stage 2.

### Next stage
Proceed to **Stage 3 — Planning and Prioritisation**. Convert approved decisions and audit findings into a prioritised, dependency-aware development plan, separating essential fixes from recommended improvements and optional future work. Preserve the current web-only scope. Native/Capacitor verification remains deferred until the owner reopens that scope. Do not begin implementation until the Stage 3 plan has been reviewed and explicitly approved by the owner.


## Final Stage 2 clarification — tags coverage

- Owner approved extending the existing tag system to **Diary and Journal**, in addition to Notes, Tasks, and Habits.
- Tags should be consistently available for supported content types and usable through the approved unified-search/organisation experience.
- This is a planning decision only; no implementation is authorised yet.
- Stage 2 decisions are now considered complete. Proceed to Stage 3 — Planning and Prioritisation.


# Stage 3 — Planning and Prioritisation (2026-12-13)

## Status
**Development plan prepared for owner review.** This plan organises the Stage 1 audit findings and all final Stage 2 decisions. It does not authorise implementation. Current scope remains the web application only; no merge to `main` without explicit approval.

## Current owner-approved product scope
- Local-first personal productivity app; no account or cloud synchronisation.
- Core content: Notes, Tasks, Habits, Diary, Journal.
- Tags are supported across all five content sections.
- Unified search is approved across all five content sections.
- Structured full backup/restore is separate from human-readable PDF/TXT exports.
- Restore merges by default, validates versioned backups, avoids duplicates, preserves relationships, previews changes, and asks the user to resolve conflicting same-ID records.
- Recently Deleted remains feature-specific; do not create one central recovery area. Preserve Habits recovery.
- Reminders remain native-only; do not build browser reminders in this web scope.
- Both dependable offline and online speech recognition are required, but engine/provider selection must follow research and comparison. No provider or implementation has been approved.
- Remove hosted feedback and obsolete Premium functionality after mapping references/dependencies.
- Improve PIN protection; encryption is separate and not approved for implementation.
- No AI assistant, generative AI, offline AI model, or AI-powered Quick Capture. Existing Quick Capture remains rules-based.
- Defer cloud sync/SQLite/CRDT.
- Preserve native biometrics; APK functionality is owner-reported, not independently verified in this web audit. Native verification is deferred until native scope is reopened.
- Do not add Diary mood tracking.

## Prioritised implementation plan

### P0 — Reliability and data safety foundations
1. **Storage resilience and corruption handling**
   - Guard parsing and validate stored data shapes; handle write/quota errors.
   - Isolate malformed records so one bad record does not crash an entire section.
   - Notify users plainly about affected information and recovery possibilities.
   - Preserve original/corrupt data; never silently reset or overwrite potentially recoverable content.
2. **Clear All Data**
   - Clear all Daily Nova-owned local content, settings, learning data, IndexedDB data, widget snapshots and Daily Nova notifications where supported.
   - Cancel pending notifications and clear delivered ones where platform APIs allow.
   - Do not clear unrelated origin storage or exported files outside the app.
   - Confirm before action and report partial failures honestly.
3. **Full backup and restore**
   - Inventory every supported data store and preference.
   - Implement versioned, validated full backup and merge-first restore.
   - Preserve IDs/relationships, avoid duplicates, preview imports, and require user choice for conflicting same-ID records.
   - Test malformed, old-version, partial, duplicate and conflicting backups.
4. **PIN protection**
   - Review current PIN setup, verification, reset/change flows, lock state and persistence.
   - Plan rate limiting/failed-attempt delays and safe handling without locking users out permanently.
   - Keep the distinction clear: PIN/app lock is not encryption.
5. **Reminder/task state consistency**
   - Resolve audit findings where Timeline task completion, reminder scheduling/cancellation and widget snapshots can diverge.
   - Keep reminder delivery native-only; no browser reminder implementation.

### P1 — Approved product capabilities and functional fixes
6. **Unified search**
   - Search Notes, Tasks, Habits, Diary and Journal.
   - Define result grouping, title/body matching, tag matching, empty states, navigation to the source entry, and sensible filters.
   - Keep indexing local/on-device and avoid sending personal content to external services.
7. **Tags across all five sections**
   - Extend current tag model and UI to Diary and Journal.
   - Ensure consistent create/apply/remove/filter behaviour and avoid orphaned or resurrected tag references.
8. **Time picker**
   - Support every minute from 00 through 59, not only five-minute increments.
9. **Dashboard and Timeline consistency**
   - Order Next Task by meaningful upcoming due date/time rather than storage order.
   - Ensure Timeline actions use the same underlying completion/streak rules as the relevant feature pages.
10. **Accessibility and interaction consistency**
    - Restore visible keyboard focus indicators; review labels and expanded-state semantics.
    - Check keyboard navigation, contrast, touch targets, dialogs, and feedback states.

### P1 — Speech recognition research and technical selection (before implementation)
11. **Offline recognition evaluation**
    - Compare maintained engines that can genuinely transcribe without network access.
    - Evaluate accuracy for relevant accents/languages, browser support, device CPU/RAM needs, model size, licensing, startup latency, and maintenance.
12. **Online recognition evaluation**
    - Compare reliable providers for transcription quality, language/accent coverage, latency, pricing, privacy/retention terms, browser compatibility and operational reliability.
13. **Mode selection and privacy design**
    - Define how the app detects availability and selects offline versus online recognition.
    - Provide a clear user-visible mode/status and fallback; do not silently transmit audio.
    - Confirm microphone activation remains user-initiated and explain external processing before online use.
    - Update privacy disclosures and consent UX to match the selected implementation.
    - Do not commit to an engine/provider until the comparison is presented and approved.

### P2 — Product cleanup and export quality
14. **Remove hosted feedback**
    - Trace and remove feedback UI/routes, Supabase integration/policies/tables if exclusively used, retry queues, local feedback copies/logs, dependencies and stale documentation.
    - Check that support contact information remains where appropriate; no replacement feedback workflow is approved.
    - Update privacy policy and tests.
15. **Remove obsolete Premium functionality**
    - Trace routes, imports, navigation, dependencies, assets and styles before removal.
    - Remove only code confirmed to be unused/obsolete; protect unrelated billing/ad functionality if any.
16. **Improve PDF/TXT exports**
    - Make exports readable, correctly formatted and robust for longer content and Unicode.
    - Keep human-readable exports distinct from full backup/restore.
17. **Branding and documentation cleanup**
    - Replace stale Lovable Open Graph/Twitter branding and generic scaffold metadata where appropriate.
    - Reconcile outdated product documentation, duplicated roadmap items and stale feature descriptions.

## P3 — Deferred / not in this implementation plan
- Local encryption-at-rest: investigate threat model, platform key protection, backup/recovery and user-friendly recovery before proposing implementation. No encryption implementation approved.
- SQLite/CRDT or cloud/multi-device synchronisation: deferred; no sync backend/account scope.
- Native biometric verification and APK/device testing: defer until native work is explicitly reopened.
- Browser reminders: not approved; reminders remain native-only.
- Diary mood tracking: not wanted.
- AI assistant, generative AI, offline AI models and AI Quick Capture: not approved.
- Any new feature not listed in approved scope requires owner review.

## Dependencies and recommended execution order
1. Establish repeatable web development and verification commands; inspect actual test setup before relying on it.
2. Storage/data contracts and error handling first.
3. Build shared data-management foundations, then Clear All Data and backup/restore.
4. Improve PIN and reminder/task consistency.
5. Implement unified search and tag coverage after data contracts are stable.
6. Fix time picker, Dashboard/Timeline, accessibility and export quality.
7. Research speech engines/providers in parallel with non-dependent work; obtain owner approval of the technical selection before integrating.
8. Remove hosted feedback and Premium after dependency mapping; update policy/docs alongside removal.
9. Run full regression and accessibility checks after implementation is complete.

## Verification requirements
- Establish actual available scripts/tooling first. Existing audit found Bun-based unit-test imports but no package test script and CI did not run those tests; do not assume tests currently execute.
- For each change, add/update focused unit tests and integration tests where applicable.
- Run lint, production build, and the configured test suite; record exact commands and outcomes.
- Test storage migrations, malformed data, quota failures, backup/restore conflict cases, Clear All Data partial failures, PIN failure handling, reminder state consistency, search/tag coverage, and export edge cases.
- Verify web behaviour in supported browsers and responsive layouts, including keyboard and screen-reader-relevant semantics.
- Native APK, biometric, and native alarm verification remain out of scope until explicitly reopened.
- No test/build/lint result is presumed passed by this plan.

## Scope and approval gates
- Stage 3 is considered prepared, pending owner review/approval of this prioritised plan.
- Stage 4 may begin only after the owner explicitly approves the plan.
- No implementation, dependency changes, migrations, or production/main-branch merges are authorised by this planning record.
- Keep all work on `setup/development-workspaces` until explicit review and merge approval.

## Historical decision reconciliation
Earlier Stage 2 notes contain interim positions that were later changed. The final decisions above and in the dated final-decision entries take precedence:
- Tags: final decision is to include Diary and Journal as well as Notes, Tasks and Habits.
- Speech recognition: final decision is to require both offline and online recognition, subject to research and provider approval.
- Backup/export separation and feature-specific Recently Deleted are approved.
Do not treat superseded interim notes as current requirements.


# Stage 3 — Planning and Prioritisation: COMPLETE (2026-12-13)

- Owner explicitly approved the prioritised Stage 3 development plan.
- Stage 3 is closed; Stage 4 — Development and Testing Foundation has begun.
- The approved plan remains the scope authority. Web-only scope continues; native/Capacitor work remains deferred.
- No merge to `main` is authorised.

# Stage 4 — Development and Testing Foundation: COMPLETE (2026-12-13)

## Foundation changes completed
1. Added the `npm test` script mapped to `bun test` in `package.json`, matching the existing unit tests' `bun:test` imports.
2. Updated `.github/workflows/ci.yml` to install Bun and run `npm test` before ESLint and the production web build.
3. Changes are committed on `setup/development-workspaces`; no application feature behaviour or user data was changed.

## Verified GitHub Actions result
- Workflow: **Daily Nova CI**, run **#95**.
- Run URL: https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49073143291
- Commit tested: `af111412d3249175c8b23da65a86b7dd5d14a38e` on `setup/development-workspaces`.
- Overall result: **success**.
- Dependency installation: passed (`npm ci --legacy-peer-deps`).
- Unit tests: passed (`npm test` / `bun test`); **56 passed, 0 failed**.
- ESLint: completed with **0 errors and 20 warnings**.
- Production web build: passed (`npm run build`).
- Build artifact: `daily-nova-web-dist` uploaded successfully.
- An earlier run (#93) was cancelled during Node setup before tests or build began; it is not the verification run used for the success claim.

## Non-blocking findings to track
1. Dependency installation reported **43 npm audit vulnerabilities** (15 moderate, 23 high, 5 critical). The install output did not provide a package-by-package assessment. Do not run a broad automatic dependency upgrade; investigate affected direct/transitive packages and compatibility before proposing changes.
2. ESLint reported **20 warnings** and no errors. These include React hook dependency warnings and Fast Refresh export warnings. Track and address them deliberately rather than suppressing rules indiscriminately.
3. Vite reported dynamic/static import chunking warnings during the successful build. These are not build failures; review if they affect loading/performance during later feature/performance work.
4. The npm postinstall hook attempted Capacitor sync before `dist/` existed and printed a missing-web-assets message, but the hook intentionally suppresses the error and dependency installation continued. Native packaging is out of current scope; avoid treating this as a verified native build.
5. GitHub Actions emitted a warning that some pinned major-version actions currently target Node.js 20 and are being run under Node.js 24. Review action versions when maintaining CI.

## Repeatable web development and verification commands
Run these from the repository root after installing dependencies:

- Install from the lockfile: `npm ci --legacy-peer-deps`
- Start the Vite development server: `npm run dev`
- Run unit tests: `npm test` (requires Bun)
- Run lint: `npm run lint`
- Create a production web build: `npm run build`
- Preview the production build locally: `npm run preview` (after building)

The CI workflow now runs dependency installation, tests, lint, production build, and uploads the web build artifact. The verified environment is GitHub Actions on Ubuntu with Node.js 22 and Bun 1.4.5. Local commands are documented, but have not yet been independently run on the owner's laptop in this session.

## Stage 4 closure and limitations
- The repository's existing web development scripts and test setup have been inspected and documented.
- CI successfully installed dependencies, ran all 56 unit tests, completed ESLint with no errors, built the web app, and uploaded the build artifact.
- The 43 reported dependency vulnerabilities, 20 lint warnings, Vite chunking warnings, postinstall Capacitor message, and GitHub Action runtime warning are recorded for deliberate follow-up. They do not block the verified web test/lint/build pipeline; do not apply broad automatic upgrades.
- The owner's personal Windows development environment has not been independently tested. The documented commands are available for that later local check, but the repeatable repository CI foundation is in place.
- Stage 4 is closed. Proceed to Stage 5 using the approved priority order, keeping all work on the dedicated working branch and web-only scope.

## Stage 4 guardrails
- Keep changes on `setup/development-workspaces`.
- Do not merge to `main` without explicit owner approval.
- Do not implement product features until Stage 4 is closed.
- Keep Developer Self-Diagnostics out of scope until Stage 8, after application updates are complete and full application testing begins.
- Native/Capacitor APK and biometric verification remain deferred until the owner reopens native scope.

---

# Stage 5 — Fix Existing Problems (work log, 2026-12-13)

**Status: In progress.** This section supersedes any earlier "Stage 5 not started" wording.

## Current branch and verification

- Working branch: `setup/development-workspaces`.
- Latest verified source commit at this log entry: `a9711d1595326f7a959a5a633966555ff936fa8e`.
- The branch is 71 commits ahead of the Stage 4 closure commit `a65c7832a2ec8179f71987c1a4d78a33d283c845`.
- Full CI run: [Daily Nova CI #49075705962](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49075705962) — **success** on the commit above.
- CI verification: **81 tests passed across 10 files**, ESLint completed with **0 errors and 20 warnings**, production web build passed, and the web build artifact uploaded.
- CI dependency installation continues to report **43 npm audit vulnerabilities: 15 moderate, 23 high, 5 critical**. Package-level details have not yet been reviewed. Do not run broad automatic upgrades; investigate exact vulnerable packages and compatibility first.
- Native Android/iOS builds and device verification remain out of scope. The successful CI build is a web production build, not a native APK build.
- No changes have been merged to `main`.

## Stage 5 implementation now present on this branch

The following approved areas have been implemented in the branch and are included in the successful CI run:

1. **Storage and data safety**
   - Safer parsing, record-shape validation, write-failure handling, and preservation of malformed originals for the main storage layer.
   - Added validated single-value JSON read/write helpers.
   - Applied safe validation/preservation to tag storage, Quick Capture learning records/weights/phrase rules, Daily Reset data, and the localStorage fallback for speech corrections.
   - First-launch storage failures no longer crash the relevant helper.
   - Reminder cancellation reads habits through the validated storage layer instead of calling `JSON.parse` directly.
2. **Clear All Data**
   - Scoped deletion to Daily Nova-owned local/session keys and the app's owned IndexedDB/widget/notification data, with failure reporting. It does not use `localStorage.clear()` against unrelated same-origin data.
3. **Full backup and restore**
   - Versioned full backup, validation, merge-first restore, duplicate detection, conflict preview and explicit conflict choices, plus Settings UI.
   - Backup and human-readable PDF/TXT exports remain separate.
4. **PIN**
   - Temporary failed-attempt throttling and visible cooldown handling.
5. **Reminders and task consistency**
   - Task reminder reconciliation and Timeline action synchronization with reminder/habit state.
   - Browser reminders remain unapproved; reminders remain native-only.
6. **Search and tags**
   - Unified local search across Notes, Tasks, Habits, Diary, and Journal.
   - Tags/category labels are available across all five content sections.
7. **Other approved fixes**
   - Time picker supports every minute value.
   - Dashboard Next Task ordering uses upcoming due dates/times.
   - Accessibility focus indicators and navigation expanded-state semantics were improved.
   - Obsolete Feedback and Premium UI/routes/code were removed. A Supabase migration to remove the old hosted feedback table was added; **the migration has not been confirmed as deployed/applied**.
   - PDF export pagination/Unicode handling and readable TXT/PDF formatting were improved.
   - Package metadata now identifies `daily-nova` version `1.2.0`; stale Lovable social image/site metadata was removed.
   - Privacy policy files were updated to remove hosted feedback claims and describe speech/online-service processing.
   - Supabase remains in the project because the Quotes feature still uses the `fetch-quotes` function; do not remove the dependency without checking that integration.

## Speech recognition research — no provider selected

The current code still uses the platform's native speech-recognition service on native devices and browser Speech Recognition on web. The current implementations request `en-US`; neither gives Daily Nova a dependable explicit offline/online selector. Do not describe the existing path as guaranteed offline.

Research shortlist (public documentation reviewed 2026-12-13):

- **Offline candidate — sherpa-onnx:** Apache-2.0 project supporting local streaming/non-streaming recognition, JavaScript, and WebAssembly. It is promising for offline browser dictation, but Nigerian-English accuracy, model footprint, performance, and browser integration still require testing. https://github.com/k2-fsa/sherpa-onnx
- **Offline candidate — browser Whisper:** Whisper models can run locally through WebGPU/WASM. Model/WASM assets require initial download and caching before later offline use; performance and memory use vary by model/device. https://www.npmjs.com/package/browser-whisper
- **Online candidate — Google Cloud Speech-to-Text V1:** Documentation explicitly lists English (Nigeria), `en-NG`. Published standard price without data logging is $0.024/minute after the first 60 free minutes shown in the pricing table. Synchronous/streaming data handling and optional data logging must be distinguished. https://docs.cloud.google.com/speech-to-text/docs/v1/speech-to-text-supported-languages and https://cloud.google.com/speech-to-text/pricing
- **Online candidate — Deepgram:** Documentation claims global English accent support, but the material reviewed does not establish a dedicated `en-NG` locale. https://developers.deepgram.com/docs/language
- AssemblyAI was also reviewed; its English page lists US, British, and Australian dialects, without a Nigeria-specific English claim. https://www.assemblyai.com/languages/english
- Google Cloud's public Speech-to-Text page states that users must be 18 or older. The project owner must not create/manage such an account personally while under 18. Any future provider account/contract must be handled by an eligible adult/organization in accordance with the provider's terms.
- Any online integration must keep provider credentials server-side, disclose external audio processing, and require an explicit user choice before sending audio. No provider has been selected and no speech-provider integration is approved yet.

## Remaining Stage 5 work and verification gaps

1. **Speech:** compare candidate models with real Nigerian-English test recordings, device CPU/RAM, model download/storage size, latency, and licensing. Obtain explicit owner approval before selecting/integrating a provider.
2. **Data tests:** add deeper tests for real IndexedDB backup/restore round-trips, Clear All Data IndexedDB deletion, pending/delivered notification cleanup, and partial-failure handling. Existing tests are useful but do not establish every native/IndexedDB path.
3. **Feature regression:** add/perform focused tests for unified search, tag operations in all five sections, time-picker values, Dashboard sorting, Timeline actions, and accessibility/keyboard flows.
4. **Corruption review:** continue inspecting remaining direct localStorage/IndexedDB persistence paths, especially any JSON read/write paths not yet using the shared safe-storage helpers.
5. **Lint:** review the 20 warnings individually. Do not suppress warnings wholesale; distinguish actual stale-closure risks from Fast Refresh-only warnings.
6. **Dependencies:** inspect the 43 npm audit findings package-by-package, determine direct/transitive exposure and production reachability, then propose compatible targeted updates. No blanket upgrade.
7. **Manual web QA:** responsive layouts, keyboard/focus, dialogs, offline mode, browser storage failure, export/restore UX, and cross-feature regression have not been manually verified in a real browser during this work.
8. **Native QA:** Android APK, native alarm behavior, notifications on physical devices, and biometrics remain deferred until the owner reopens native scope.
9. **Privacy/security investigation:** encryption-at-rest remains research only. Do not implement encryption or cloud sync without a separate approved design.

## Next working sequence

- Continue closing storage/corruption gaps and add focused tests.
- Review backup/clear-all IndexedDB and native-notification paths with dedicated tests where feasible.
- Review lint warnings and dependency audit findings without broad suppressions/upgrades.
- Continue speech research and present a final shortlist for owner approval; do not integrate a provider yet.
- Perform web regression/accessibility checks where a browser test environment is available.
- Update this handover after each meaningful verified batch.

**Stage 5 remains in progress. Stage 6 has not started.**

---

## Stage 5 verification update — 2026-12-13 (latest batch)

- Latest source branch commit at this update: `336c31a269f1e34e65baaa1462f3e2f65f000cf0`.
- CI run [Daily Nova CI #49076457057](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49076457057) completed successfully on that commit.
- Verification: **89 tests passed across 11 files**, ESLint completed with **0 errors and 20 warnings**, production web build passed, and artifact upload passed.
- New regression coverage added:
  - Extracted unified search filtering into `src/lib/search.ts`; added tests for all five sections, case-insensitive title/body/category matches, section filtering, query trimming, sorting, and no-match results.
  - Added Clear All Data tests for deletion of both Daily Nova IndexedDB databases and reporting a blocked database deletion.
  - Added tag normalization and case-insensitive duplicate-prevention coverage.
- CI now prints full dependency-audit and production-only dependency-audit summaries so vulnerabilities can be assessed separately from development tooling.

### Dependency audit — unresolved security blocker

The latest CI npm audit reported:
- All dependencies: **43 findings** — 15 moderate, 23 high, 5 critical.
- Production dependency graph (`npm audit --omit=dev`): **11 findings** — 7 high, 4 critical.
- Production-graph packages flagged include `@capacitor/android`, `@capacitor/ios`, `cross-spawn`, `tar`, `@isaacs/brace-expansion`, `@xmldom/xmldom`, `glob`, `lodash`, `minimatch`, `ws`, and `zod`.
- Four production-graph critical findings are associated with `@capacitor/android`, `@capacitor/ios`, `cross-spawn`, and `tar`. The audit graph does not by itself prove whether each transitive package is bundled into the web client; it does establish that the dependency tree needs remediation.
- Full audit also identifies direct/development package concerns including `@capacitor/assets`, `@tailwindcss/typography`, `postcss`, and `vite`. Some suggested fixes are major-version changes (notably `@capacitor/assets`, `@tailwindcss/typography`, and `zod`), so do not blindly apply `npm audit fix --force`.
- No dependency upgrades have been made in this update. A targeted package-by-package remediation plan and compatibility verification remain necessary. Do not mark security review complete while the production audit still reports critical findings.

### Speech API cost research — 2026-12-13

Online speech-to-text APIs generally charge by audio duration after any free allowance or trial credits; they are not necessarily monthly subscriptions. Published examples at the time of review:
- Google Cloud Speech-to-Text V1: first 60 minutes/month free on listed standard SKUs; then $0.024/minute for standard recognition without data logging. https://cloud.google.com/speech-to-text/pricing
- OpenAI transcription: `gpt-4o-mini-transcribe` estimated at $0.003/minute; `gpt-4o-transcribe` at $0.006/minute; live transcription at $0.017/minute. https://platform.openai.com/pricing/
- Deepgram: $200 free starting credit is advertised; Nova-3 Multilingual pay-as-you-go rate shown at $0.0058/minute (promotional rate on pricing page). https://deepgram.com/pricing
- AssemblyAI: free tier/credits are advertised, with up to 185 hours of pre-recorded and 333 hours of streaming transcription in its current pricing page; paid examples include $0.15/hour for Universal-2 and $0.21/hour for Universal-3.5 Pro. https://www.assemblyai.com/pricing
- These are provider-published USD prices and may change. They exclude possible hosting, secure proxy/backend, storage, taxes, and currency-conversion costs.
- For Daily Nova, offline transcription remains the privacy-first, no-per-minute-bill option if the device can run a suitable model. Online transcription should be optional, explicitly user-initiated, and sent through a secure server-side integration with spend limits; no provider has been selected or integrated.
- The offline candidates remain sherpa-onnx and browser Whisper. Their Nigerian-English quality, model size, device performance, and browser offline behaviour still require device testing before selection.

### Stage 5 status after this batch

**Stage 5 is not yet closed.** The feature implementation and current automated CI checks are substantially advanced, but the following closure conditions remain:
1. Resolve or explicitly risk-accept the 4 critical and 7 high production-graph dependency findings after targeted compatibility review.
2. Complete real-browser responsive, keyboard, accessibility, offline-storage, backup/restore, and cross-feature regression checks. These have not been manually performed in a real browser in this work session.
3. Complete the remaining speech-engine accuracy/performance evaluation on suitable devices; obtain owner approval before any online provider integration.
4. Review the 20 ESLint warnings individually.
5. Native APK, physical-device notification/alarm and biometric tests remain deferred under the current web-only scope; do not imply they passed.

No changes were merged to `main`. Stage 6 has not started.



## Stage 5 status check — 2026-12-13 (latest handover/CI confirmation)

- The documentation-only follow-up commit `e408425e0d1f8c6245bc5019102422f0cf766fc4` was verified by Daily Nova CI run [#49076584131](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49076584131): dependency install, audit-report step, tests, ESLint, web build, and artifact upload all completed successfully.
- The most recent application-code verification remains [CI #49076457057](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49076457057): 89 tests passed across 11 files, 0 ESLint errors (20 warnings), production web build and artifact upload passed.
- No failing test or failed CI job is present in these two latest runs. The outstanding items are unresolved review/QA work, not a failing automated pipeline.
- The dependency audit details were inspected from the CI log: production dependency graph reports 11 findings (7 high, 4 critical), including Capacitor Android/iOS, cross-spawn, tar, and several transitive packages; `zod` is a direct high-severity finding. Full dependency graph reports 43 findings (15 moderate, 23 high, 5 critical). These findings must be remediated with compatible lockfile updates or explicitly risk-accepted; they are not fixed by a green build.
- ESLint warning locations were identified: `src/App.tsx`, `src/components/LockScreen.tsx`, `src/components/reminders/ImageStrip.tsx`, `src/pages/Quotes.tsx`, and `src/pages/Tasks.tsx`, plus Fast Refresh-only warnings in shared UI/context modules. Hook warnings require source review; no blanket suppression was applied.
- Speech research confirms that the Web Speech API has no developer API key or metered API account to pay for, but browser implementations vary and may send audio to a remote speech service. It is therefore a no-direct-API-bill option, not a guaranteed free, provider-independent cloud model. MDN documents the online and optional on-device modes: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API
- Stage 5 remains open: dependency remediation/risk decision, real-browser QA, remaining speech candidate evaluation, and individual hook-warning review are not complete. Native APK/device tests remain deferred by scope. No changes were merged to `main`.


## Voice transcription architecture proposal — 2026-12-13

A separate proposal was added at `docs/VOICE-TRANSCRIPTION-ARCHITECTURE.md` (commit `2f954a54893d7dd6c18af349b1f57bfd1e1f4aaf`). It records the owner's requested multi-engine direction without selecting or integrating an engine/provider:
- Compare multiple offline engines: whisper.cpp WASM, sherpa-onnx, and browser/device on-device Web Speech where available.
- Keep online choices as adapters; browser Web Speech has no direct per-minute API bill but browser availability and remote processing vary. Hosted providers are not assumed free forever.
- Offline-first selection; never silently switch to online or transmit audio. Ask before external processing. Avoid parallel multi-cloud uploads in normal use.
- Preserve original transcript and identify engine. Allow user retry/compare another engine.
- Personal correction learning is local phrase mapping: compare original transcript with user's saved edit, suggest a likely correction (e.g. Forge X → ForgeX), ask whether to remember, store accepted mappings locally, apply at safe phrase boundaries, longest phrase first, and retain undo/original text. Do not rewrite meaning or train/upload a cloud model.
- Benchmark candidates using consented, non-sensitive Nigerian-English samples and measure WER, names/phrase accuracy, latency, RAM/CPU, download size, offline behaviour, compatibility, privacy, licence and cost.

The current CI log confirms existing speech-correction unit coverage for personal names, multi-word phrases, no-change edits, case-only edits, multiple corrections, whole-word matching, longest-phrase-first application and empty dictionaries. This is a tested foundation, not proof of end-to-end UI learning quality or actual transcription accuracy.

Official research references: MDN Web Speech API (https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API); MDN SpeechRecognition (https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition); whisper.cpp WASM example (https://github.com/ggml-org/whisper.cpp/tree/master/examples/whisper.wasm); sherpa-onnx (https://github.com/k2-fsa/sherpa-onnx).

No engine/provider has been approved or integrated. The architecture is a proposal awaiting the owner's review and real-device benchmarking.

## Stage 5 closeout remains blocked

Latest production dependency audit log lists 11 production-tree findings: 4 critical (direct `@capacitor/android`, direct `@capacitor/ios`, transitive `cross-spawn`, transitive `tar`) and 7 high (including `zod` direct and transitive packages). The full dependency graph lists 43 findings. Several non-production packages also require updates. The report indicates patched versions exist for many packages, but the lockfile must be regenerated and tested; no blind `npm audit fix --force` was run. ESLint has 20 warnings, including 7 hook dependency warnings and 13 Fast Refresh warnings. Automated checks pass; real-browser QA and actual supported-device transcription benchmarks remain outstanding. Stage 5 must not be marked complete until these are resolved or the owner explicitly accepts documented residual risks. Native APK/device verification remains out of scope. No changes were merged to `main`.


## Voice engine architecture decision and source inspection — 2026-12-13

**Owner-approved direction:** Build a reusable ForgeX Digital Personal Voice Engine as a separate TypeScript package inside a shared development workspace (Option A). Daily Nova is the first integration. Nova Companion and other apps may reuse the package later. Keep each app's personal vocabulary profile isolated by default.

The owner also approved:
- No user-facing voice-engine settings, engine selectors, offline/online mode controls, vocabulary-management settings, or routine correction-confirmation prompts.
- The engine should manage itself invisibly; optional feedback about transcription quality may be requested occasionally, must be dismissible, and must not attach recordings or private transcript content by default.
- Silent, conservative, confidence-gated vocabulary learning; do not learn punctuation.
- Spoken punctuation commands are processed only on the original raw transcript before insertion into the editor. Ordinary words such as "comma" must not be converted when command intent is ambiguous.
- Once inserted, user-entered punctuation and edits must remain untouched. Do not re-run formatter/correction processing on edited text.
- No silent off-device audio processing. If a recognition route sends audio externally, disclose it and obtain an explicit user choice before doing so.

Updated architecture: `docs/VOICE-TRANSCRIPTION-ARCHITECTURE.md` (commit `a4995c7014ab2e9371e8451e0e675ad536def900`, followed by a layout clarification commit). The document now records the reusable package strategy, product UX, punctuation rules, learning safeguards, app isolation, provider candidates, evaluation requirements, and test criteria. No speech provider is selected.

### Source inspection completed

Inspected on `setup/development-workspaces`:
- `src/lib/speech-format.ts` — broad regex conversion of spoken punctuation/layout words; it also normalizes spacing, capitalization and ending punctuation. Context-aware command detection and strict edit-boundary protection are not yet implemented.
- `src/lib/speech-corrections.ts` — IndexedDB/localStorage dictionary, word-token LCS edit extraction and longest-phrase-first application. Further safeguards are needed to exclude punctuation/layout changes and ambiguous rewrites.
- `src/hooks/use-speech-recognition.ts` — separate Capacitor-native and browser Web Speech implementations; both currently use `en-US`, format raw speech, apply learned corrections and expose `learnCorrections(finalText)`.
- `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `bun.lock`, and `.github/workflows/ci.yml` — current app is rooted at repository root; package manifest has no workspaces declaration; Vite and TypeScript aliases/includes point to root `src/`; CI runs npm install/test/lint/build from root.

**Important workspace safety finding:** Do not move the existing app into an `apps/daily-nova` directory as the first step. The safer initial layout is to keep the existing app at repository root and add `packages/personal-voice-engine/`. Workspace configuration and lockfile changes must be planned and verified separately.

### Still pending

- Trace all UI components that call `learnCorrections(finalText)`. GitHub code search did not return indexed matches in this pass, so the call-site audit is not yet complete.
- Inspect all voice input call sites and the full data lifecycle before changing APIs.
- Design the minimal package boundary and workspace configuration while preserving current Vite/Capacitor/CI assumptions.
- Implement the confidence-gated learner, context-aware spoken formatting and strict punctuation protection only after the call-site audit.
- Benchmark offline/online recognition candidates on supported target devices; no engine/provider selection yet.
- Add package-level and end-to-end regression tests.

No application source code was changed in this work session. No workspace migration, dependency change, recognition-provider integration, or merge to `main` was performed. Stage 5 remains in progress.


### Voice UI call-site audit completed — 2026-12-13

The app-level consumers of `useSpeechRecognition` are exactly:
- `src/pages/Notes.tsx`
- `src/pages/Diary.tsx`
- `src/pages/Journal.tsx`
- `src/components/QuickCapture.tsx`

Each appends recognized text to an existing editor value and invokes `learnCorrections(finalEditorText)` when saving. No other app-level hook call sites were found in the inspected `src/` source tree; Tasks, Timeline, Settings and App do not directly use the speech hook.

**Critical learning defect confirmed:** the hook stores emitted transcript segments, then compares every segment against the entire final editor content. Existing saved text, manually typed content, and other dictation sessions can therefore contaminate the comparison and produce incorrect learned mappings. This is especially risky when editing an existing entry. Learning is fire-and-forget from save handlers and does not currently define a contained failure path.

The architecture document now records the call-site audit, defect, implications, and proposed safe sequence. Next is to design a session-scoped transcript/insertion contract and tests before changing code. No source code or package/workspace files have been changed. Stage 5 remains in progress.


## Owner decision — multiple transcription engines and free-first online strategy (2026-12-13)

The owner has confirmed:
- **Engine architecture: multiple.** Support multiple interchangeable recognition engines/adapters for both offline and online transcription.
- **Online priority: free-first.** Use available free allowances/credits first, then prefer the lowest-cost provider that meets quality, privacy, Nigerian-English accuracy, reliability and technical requirements. Avoid unexpected charges.

This does **not** mean all engines should run simultaneously. The agreed design is one engine per ordinary transcription session, with sequential fallback only within routes the user has explicitly consented to. No parallel multi-provider cloud uploads. Preserve the raw transcript and engine/provider metadata; allow a user-initiated retry/compare without silently replacing an existing transcript. Never silently switch from offline to online or to an undisclosed provider.

### Candidate classification (provider pricing pages checked 2026-12-13)

- **Offline:** whisper.cpp (including WASM) and sherpa-onnx are open-source/local candidates with no per-minute API bill; local model download, device storage, CPU/RAM and battery still have costs. Browser Web Speech can be offline only where the browser supports explicit on-device recognition and the required language pack; support is limited and must be verified.
- **Online free/credit candidates:** AssemblyAI advertises up to 185 hours pre-recorded and 333 hours streaming in its free tier, no credit card to start. Deepgram advertises $200 starting credit, no credit card required to start, then usage-based billing. Both are candidates, not selected providers.
- **Conditional online options:** Browser-managed Web Speech has no direct per-minute API bill to Daily Nova in its normal browser-managed flow, but it may send audio to a remote service and browser/vendor availability and privacy controls vary. Google Cloud Speech-to-Text lists 60 free minutes/month for certain V1 standard SKUs, with paid use thereafter; V2 has separate pricing.
- **Paid online option:** OpenAI currently lists gpt-transcribe at $0.0045/minute and gpt-live-transcribe at $0.017/minute. No general free API transcription allowance is assumed.

Official current references:
- MDN Web Speech/on-device processing: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API
- AssemblyAI pricing: https://www.assemblyai.com/pricing
- Deepgram pricing: https://deepgram.com/pricing
- Google Cloud Speech-to-Text pricing: https://cloud.google.com/speech-to-text/pricing
- OpenAI transcription model and pricing: https://developers.openai.com/api/docs/models/gpt-transcribe and https://developers.openai.com/api/docs/pricing

Prices/free allowances are snapshots and may change; they are not lifetime guarantees. Hosting, secure proxy, storage, tax, currency conversion and operational costs may also apply. Free quota exhaustion must stop the provider route rather than silently start paid usage. Credentials must remain server-side. Any provider account/payment must follow provider eligibility terms and be handled by an eligible adult/organisation where required.

### Provider evaluation order and safeguards

- Prioritise AssemblyAI and Deepgram for initial hosted-provider evaluation because of their advertised free entry offers; retain browser-managed Web Speech and Google Cloud as conditional candidates, and OpenAI as a paid comparison candidate.
- No online provider becomes the default until real Nigerian-English benchmark recordings and privacy/terms reviews are complete.
- Evaluate offline whisper.cpp and sherpa-onnx on actual supported devices for accuracy, latency, model size, RAM/CPU, battery, browser compatibility and licence.
- Microphone activation remains user-initiated. External audio processing requires contextual disclosure and explicit user choice. Sequential fallback is allowed only among providers covered by that consent. No recordings stored by default.
- The existing approved invisible-by-default UX remains: no technical engine/provider settings or selectors; no routine correction prompts; occasional optional, dismissible quality feedback only.

The detailed decision is recorded in `docs/VOICE-TRANSCRIPTION-ARCHITECTURE.md` (commit `b0912b20982ffb6fbcafb1918391735ed3d09da8`). The reusable ForgeX Digital Personal Voice Engine and Option A package strategy remain the approved direction.

**Decision recorded; implementation/provider selection not authorised.** Speech evaluation and any integration remain pending. Stage 5 remains in progress and must not be closed until its separate security, regression, browser QA, lint and speech evaluation requirements are completed or explicitly risk-accepted. No changes to `main`.


## Open-source online transcription research update — 2026-12-13

The owner asked for a deeper review of online transcription options and confirmed the multi-engine architecture plus free-first online priority. The separate architecture document was expanded in commit `6981ce6c74eda7e2e7b4b72b9a19c09e4235c8df`.

### Important distinction

Open-source recognition software can be run as a self-hosted online service without paying a third-party transcription API per minute. This does not make online hosting free: compute, storage, bandwidth, monitoring, security maintenance and operations still cost money. A self-hosted service also receives audio off-device and therefore requires the same explicit user disclosure/choice as another online provider.

### Additional open-source online candidates

- **faster-whisper / WhisperLive via ScribeCrate Live:** self-hosted real-time WebSocket and REST transcription server; CPU and optional NVIDIA GPU deployment. Initial server candidate for a proof of concept.
- **sherpa-onnx streaming/WebSocket server:** open-source runtime with streaming and non-streaming recognition, suitable for self-hosted deployment.
- **Vosk API/server:** Apache-2.0 open-source recognition runtime with server/client options and streaming use cases; candidate where a lighter model is suitable.
- **whisper.cpp:** open-source local/server runtime; its WASM browser example can run fully locally but has performance/memory constraints.

Research links:
- https://github.com/hwdsl2/scribecrate-live
- https://github.com/hwdsl2/scribecrate
- https://github.com/k2-fsa/sherpa-onnx
- https://github.com/alphacep/vosk-api
- https://github.com/ggml-org/whisper.cpp/tree/master/examples/whisper.wasm
- https://github.com/ggml-org/whisper.cpp#memory-usage

### Model delivery decision proposal (within approved architecture)

Do not bundle multiple large models into the base app or APK. Keep the app/runtime lightweight and download one compact offline model as a separate, versioned asset when voice is first used and a suitable connection is available. Cache it locally. Keep a second offline engine/model as an optional fallback download, not a mandatory install dependency. Show download size, verify model integrity/licence, handle interrupted downloads/storage limits, and allow optional model removal. No installed offline model means offline recognition is unavailable; do not silently switch online.

For web, test lazy-loaded WASM/model assets, browser storage, WebGPU, CPU/RAM and compatibility. Native model packaging is still deferred until the owner reopens native scope.

### Updated evaluation shortlist

- Offline/local: sherpa-onnx, whisper.cpp, Vosk; browser on-device Web Speech only where explicit on-device mode and language-pack support are confirmed.
- Online/self-hosted: ScribeCrate Live/faster-whisper, sherpa-onnx streaming server, Vosk server.
- Online hosted free/credit: AssemblyAI and Deepgram.
- Conditional: browser-managed Web Speech and Google Cloud limited free allowance.
- Paid comparison: OpenAI transcription.

No engine/provider/model/host has been selected or integrated. Use the same consented, non-sensitive Nigerian-English samples to compare word error rate, local names/technical terms, latency, download size, RAM/CPU/battery, hosting cost, concurrent-user capacity, privacy, licence and reliability. One engine per session; sequential fallback only within a route explicitly permitted by the user. No parallel cloud uploads. Free quotas exhausted means stop that route rather than silently bill.

## Stage 5 — updated verification and closeout status — 2026-12-13

- Documentation-only commit `e408425e0d1f8c6245bc5019102422f0cf766fc4` CI run `49076584131` was checked after it completed: dependency install, audit diagnostics, tests, ESLint, web build and artifact upload all succeeded.
- Latest code batch `336c31a269f1e34e65baaa1462f3e2f65f000cf0` CI run `49076457057` succeeded; 89 tests passed across 11 files; ESLint had 0 errors and 20 warnings; production web build and artifact upload passed.
- The audit diagnostics are informational, not a failing CI gate. They reported 43 total findings (15 moderate, 23 high, 5 critical) and 11 findings in the production dependency tree (7 high, 4 critical). Production-tree packages included direct `@capacitor/android`, `@capacitor/ios`, `zod`, and transitive `@isaacs/brace-expansion`, `@xmldom/xmldom`, `cross-spawn`, `glob`, `lodash`, `minimatch`, `tar`, and `ws`. These are dependency-tree findings; they do not by themselves prove each package is shipped in the web bundle.
- Official Capacitor advisory GHSA-rvm3-566m-v7fv identifies patched 8.x releases including 8.3.5, 8.4.3 and 8.5.1 depending on affected range. The installed Capacitor version set and plugin compatibility must be checked as a coordinated set before updating. Cross-spawn advisories include patched 7.1.0/7.1.1 ranges depending on advisory; zod's npm audit suggested 4.6.7 as a major-version fix from the current Zod 3 line. Do not use a blanket force-upgrade or blindly jump Zod major versions. Exact transitive dependency paths and compatible updates still need to be resolved with a regenerated lockfile and regression tests.
- ESLint's 20 warnings were individually enumerated in CI logs: 7 React Hooks exhaustive-deps warnings and 13 Fast Refresh export warnings. The hook warnings are in App.tsx, LockScreen.tsx, reminders/ImageStrip.tsx, Quotes.tsx, Tasks.tsx and Timeline.tsx; the remaining Fast Refresh warnings are in FormatPicker.tsx, UI primitives (badge, button, form, navigation-menu, sidebar, sonner, toggle) and rich-text.tsx. No warnings were suppressed. Hook effects need behavioural review before changing dependencies; Fast Refresh warnings may be addressed by separating non-component exports where appropriate.
- No real-browser interactive/responsive/accessibility regression run has been completed in this session. CI currently tests unit code and compiles the web app but does not launch a browser.
- No actual target-device offline model benchmark or online-provider/self-hosted endpoint test has been completed. The owner-approved architecture is documented, but provider/model/hosting selection and integration are not authorised by the research decision alone.
- Native APK, physical-device notifications/alarms and biometrics remain outside the current web-only scope.

**Stage 5 remains in progress.** It must not be marked complete while critical/high dependency findings remain unresolved, the 7 hook warnings are unreviewed, browser QA is unperformed, and speech candidates have not been benchmarked. The successful CI runs prove the existing tests/lint/build pipeline passes at the recorded commits; they do not prove these remaining areas are safe or complete. Do not merge to `main`.


### Dependency audit detail — exact locked versions inspected

The package-lock at the latest code batch was parsed to identify the exact installed versions, not just manifest ranges:

| Package | Locked version(s) found | Audit significance |
|---|---|---|
| `@capacitor/android` | 8.1.0 | Critical; direct |
| `@capacitor/ios` | 8.1.0 | Critical; direct |
| `@capacitor/core` | 8.1.0 root; 7.5.0 nested under AdMob plugin | Check Capacitor family/plugin alignment before coordinated update |
| `@capacitor/cli` | 8.1.0 root; 5.7.8 nested under assets tooling | Mixed major versions in tree; inspect dependency paths |
| `cross-spawn` | 7.0.6 | Critical; transitive; patched upstream release must be selected |
| `tar` | 7.5.10 root; 6.2.1 nested under `@capacitor/assets` | Critical; transitive; both paths require resolution |
| `@xmldom/xmldom` | 0.8.11 root; 0.7.13 nested in two packages | High; multiple vulnerable copies |
| `zod` | 3.25.76 | High; audit's suggested remediation is Zod 4.6.7 (major migration) |
| `glob` | 10.4.5 root; 7.2.3, 9.3.5 and 11.0.3 nested | High; multiple copies |
| `lodash` | 4.17.21 | High |
| `minimatch` | 3.1.2, 3.0.5, 8.0.7, 9.0.5 and 10.1.1 | High; multiple copies |
| `ws` | 8.18.3 | High |
| `@isaacs/brace-expansion` | 5.0.0 | High |

The audit also reports other findings outside the production-only dependency graph, including `@capacitor/assets` (suggested fix 4.0.0 is a major version), `@tailwindcss/typography` (suggested fix 0.5.4 is a major downgrade from the current 0.5.16 range), `postcss`, `vite`, and several transitive packages. The audit's suggested fixes are not all safe to apply mechanically. npm's own guidance says to inspect semver-major recommendations and dependency paths before applying them: https://docs.npmjs.com/auditing-package-dependencies-for-security-vulnerabilities/.

The Capacitor critical advisory GHSA-rvm3-566m-v7fv describes a remote-content/origin issue and lists patched 8.x versions including 8.3.5, 8.4.3 and 8.5.1 for their respective affected ranges: https://github.com/ionic-team/capacitor/security/advisories/GHSA-rvm3-566m-v7fv. The lock currently contains 8.1.0 for Android and iOS, which is inside the affected range. The fact that native builds are deferred does not make it appropriate to silently ignore this for future app releases.

Cross-spawn's Windows command-injection advisory lists 7.1.0 as a patched version for one critical issue, with further December 2026 advisories requiring 7.1.1 for another affected range: https://github.com/advisories/GHSA-ghv9-86vm-4v8m and https://github.com/advisories/GHSA-w3gc-668g-rf8f. The locked 7.0.6 needs updating through its parent dependency path.

**No package or lockfile update has been made.** The safe next step is to regenerate the lockfile in a controlled Node/npm environment using a reviewed, coordinated set of updates, then rerun tests, lint, build and audit. Do not claim the critical/high findings have been fixed until a fresh audit verifies that.
## Owner clarification — one offline model and strict no-paid transcription (2026-12-13)

The owner has now decided:
- Ship **one offline speech-recognition model only** to avoid unnecessary storage and device-memory use.
- Keep the online architecture capable of multiple adapters with sequential fallback, not simultaneous transcription.
- Daily Nova must remain completely free: no paid API feature, subscription, automatic billing, auto-recharge, or paid fallback.
- A free trial or credit is not treated as permanently free. Once the free allowance is exhausted, that route must stop.

### Offline model recommendation

The recommended first candidate is **sherpa-onnx + one compact int8 English streaming Zipformer model** (sherpa-onnx-streaming-zipformer-en-2023-06-26). Its documented int8 model assets total roughly 70 MB, and sherpa-onnx supports JavaScript/WebAssembly and multiple platforms. The specific model is English-only and trained on LibriSpeech, so Nigerian-English accuracy is not established. This is a capacity-first candidate pending benchmark, not a verified final winner. Ship/download only one model; if it fails accuracy/performance testing, replace it rather than requiring a second model. Keep model assets separate from the base app, cached and removable. References: https://github.com/k2-fsa/sherpa-onnx and https://k2-fsa.github.io/sherpa/onnx/pretrained_models/online-transducer/zipformer-transducer-models.html.

Whisper.cpp is a comparison reference only, not a second installed offline model. Official reference model sizes: tiny 75 MiB/~273 MB RAM; base 142 MiB/~388 MB RAM. https://github.com/ggml-org/whisper.cpp#memory-usage.

### Online provider classification — no-paid production rule

- **Browser-managed Web Speech API:** conditional zero-direct-bill route, but it may send audio to a browser/vendor remote service. Browser support, availability, privacy and quality vary. It is not an open-source provider-independent server and is not guaranteed everywhere. Use only with explicit disclosure/choice. MDN: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API.
- **Self-hosted open-source engines:** faster-whisper/WhisperLive, sherpa-onnx server and Vosk server have no per-minute model licence/API charge, but operating a reliable online service still requires compute, electricity, bandwidth, storage, security and maintenance. Investigate only if existing ForgeX infrastructure can host it at zero incremental cost.
- **AssemblyAI:** current pricing page advertises up to 185 pre-recorded and 333 streaming free hours without a card, while its support article describes a $50 limited trial that stops when used and requires upgrade to continue. Conflicting provider descriptions mean do not rely on the higher figure without account confirmation. Not lifetime-free.
- **Deepgram:** $200 free starting credit, no card and no expiry advertised; after credits are consumed, usage is paid. Not lifetime-free.
- **Google Cloud:** limited free allowance then paid; excluded from no-paid production route.
- **OpenAI:** paid API; excluded.
- **PlotWeaver STORM ASR 2.0:** provider-published Nigerian-language benchmark is interesting (including Nigerian English), but API trial is 100 minutes for 7 days with a card on file and ongoing usage is paid. Excluded from production under the no-paid rule. Benchmark/API: https://www.plotweaver.app/research/storm-asr-2-0-benchmark and https://www.plotweaver.app/api-reference.

**Recommendation:** Do not integrate any provider that can start paid billing. Evaluate browser-managed Web Speech only as a conditional free adapter with clear remote-processing disclosure. In parallel, investigate whether ForgeX Digital already has suitable infrastructure for a self-hosted open-source online engine at zero additional cost. If no genuinely free online route is available, keep offline dictation available and explain the limitation rather than silently charging or uploading audio.

## Stage 5 — targeted React Hooks warning fixes (2026-12-13)

On branch setup/development-workspaces, corrected the seven React Hooks dependency warnings in:
- src/App.tsx — reminder effects now depend on the reminder object they actually read.
- src/components/LockScreen.tsx — biometric handler is memoised, the effect includes its dependencies, and asynchronous availability updates are ignored after cleanup.
- src/components/reminders/ImageStrip.tsx — effect now derives stable IDs from a stable key instead of using an untracked array/complex dependency expression.
- src/pages/Quotes.tsx — daily quote fetch callback is held in a ref updated each render; effect tracks both online and fetched state.
- src/pages/Tasks.tsx — thumbnail preload effect now tracks thumbnail cache changes.
- src/pages/Timeline.tsx — timeline loader/time formatter are memoised and effect tracks the loader.

These changes were committed as separate file updates ending at commit 06e317464acb8498236502b334d5cbd00204711c. Each intermediate CI run was cancelled by the next rapid push; the final commit's CI run 49115919526 was in progress at handover time. **Do not claim the hook warnings are resolved until that final run's lint result is inspected.** The 13 Fast Refresh export warnings are separate development-refresh warnings and were not suppressed or refactored in this batch.

### Stage 5 remains open

The code fixes above do not close the remaining security/browser verification blockers:
- Production dependency audit previously reported 4 critical and 7 high findings. No dependency lockfile remediation has yet been committed.
- Real-browser responsive, keyboard, accessibility, storage, backup/restore and cross-feature QA remains outstanding.
- IndexedDB backup/restore round-trip, notification cleanup and partial-failure tests remain outstanding.
- Full real-device Nigerian-English recognition benchmark remains outstanding. Native APK/device tests remain deferred under the agreed web-only scope.
- The final code CI run must pass tests, lint and build before this hook-fix batch is considered verified.

Do not mark Stage 5 complete, begin Stage 6, or merge to main until remaining blockers are resolved or the owner explicitly accepts documented residual risks.

 
## Stage 5 verification and security remediation experiment — 2026-12-13

### React Hooks warning remediation verified

The code batch ending at commit 06e317464acb8498236502b334d5cbd00204711c was tested by Daily Nova CI run 49115923284:
- 89 unit tests passed across 11 files.
- ESLint: 0 errors and 12 remaining warnings.
- All 7 prior React Hooks exhaustive-deps warnings are gone.
- The 12 remaining warnings are Fast Refresh export-boundary warnings in shared UI/context modules; they are development-refresh warnings, not hook dependency warnings. They were not suppressed.
- Production web build and artifact upload passed.

The subsequent documentation commit 4cac6950618ca2dc7418a63951f4ce40d7b32f95 passed Daily Nova CI run 49116051218. This is a docs-only follow-up and does not replace the code verification run above.

### Isolated non-forced npm audit fix experiment

To investigate the critical/high findings without risking the active working branch, an isolated branch was created:
- Branch: setup/audit-remediation-experiment
- Starting point: 4cac6950618ca2dc7418a63951f4ce40d7b32f95
- Experiment workflow: .github/workflows/audit-remediation-experiment.yml
- Workflow run: 49116152042 — success
- Experiment branch lockfile commit: 8cf7cdb13eac73f7a940929b663a146f8f29876a
- Artifact: dependency-remediation-review (run 49116152042; artifact ID 16677530283)
- The workflow ran npm audit fix without --force, then ran tests, lint and production build. All passed.

Audit result after non-forced remediation:
- Full dependency tree: 22 findings (16 moderate, 5 high, 1 critical), down from 43 (15 moderate, 23 high, 5 critical).
- Production dependency tree: 2 high, 0 critical, down from 11 (7 high, 4 critical).
- Remaining production findings:
  - tar: multiple advisories; locked 7.5.24 is still affected by advisories requiring tar 8.0.2 or later. The dependency path is @capacitor/cli 8.1.0, which currently requires tar ^7.5.3.
  - zod: direct dependency remains at 3.25.76; npm audit suggests 4.6.7, which is a major-version migration and needs source compatibility review.
- Full-tree remaining direct/high findings include @capacitor/assets (major fix to 4.0.0), vite (major fix to 8.4.2), and zod (major fix to 4.6.7), alongside transitive moderate findings. Do not force these upgrades.

**Important compatibility issue discovered in the experiment lockfile:** npm audit fix moved @capacitor/android and @capacitor/ios to 8.7.1, whose peer requirement is @capacitor/core ^8.7.0, but left root @capacitor/core at 8.1.0 and @capacitor/cli at 8.1.0. The AdMob plugin remains 7.2.0 and carries a nested Capacitor Core 7.5.0 dependency, whereas an upstream AdMob 8.x release line exists for Capacitor 8. Therefore the experiment lockfile must not be copied into the working branch as-is. Capacitor core, CLI, Android, iOS, and AdMob need a coordinated compatibility review and native verification when scope permits. The successful web build does not establish native compatibility.

The experiment branch is isolated and has not been merged into setup/development-workspaces or main. No dependency changes have been applied to the active working branch. The experiment demonstrates that compatible non-forced updates can remove all production critical findings and reduce high findings from 7 to 2, but the remaining tar and zod findings still need safe resolution.

### Updated speech decision

Owner-approved:
- Exactly one offline model in the product, to limit device storage use.
- Multiple online adapters may exist, with sequential fallback only.
- Daily Nova must remain completely free: no paid APIs, subscriptions, automatic billing, auto-recharge, or paid fallback.
- A free trial/credit is not considered permanently free; stop the route when the allowance ends.

Recommended first offline candidate: sherpa-onnx with the compact int8 English streaming Zipformer model (roughly 70 MB model assets). Its model card says English-only and trained on LibriSpeech; Nigerian-English accuracy is not proven. Treat it as a single capacity-first candidate pending benchmark. If it fails, replace it rather than adding a second installed model.

Online policy:
- Browser-managed Web Speech may be a conditional no-direct-API-bill adapter, but remote processing, provider terms and browser support vary.
- Self-hosted open-source engines have no per-minute software fee but still require infrastructure/operations. Consider only if ForgeX already has suitable infrastructure at zero incremental cost.
- AssemblyAI and Deepgram have limited free allowances/credits, not lifetime-free guarantees. AssemblyAI's current pricing page and its support article describe different free limits; verify before relying on either.
- Google Cloud, OpenAI and PlotWeaver STORM ASR 2.0 are not eligible for production under the strict no-paid rule. STORM ASR 2.0 has a provider-published Nigerian-language benchmark but ongoing API usage is paid after a short trial.
- No provider, server host or offline model has been integrated. Actual Nigerian-English and target-device benchmark remains required.

See docs/VOICE-TRANSCRIPTION-ARCHITECTURE.md for the expanded evaluation and privacy requirements.

### Current Stage 5 status — still open

Completed/verified:
- Main approved reliability, data-management, backup/restore, PIN, reminder consistency, unified search, tag scope, time picker, Dashboard/Timeline, accessibility and export changes are present on the working branch as recorded in earlier Stage 5 entries.
- 89 unit tests pass; production web build passes.
- Seven React Hooks dependency warnings fixed and verified gone.
- A safe isolated npm audit experiment has reduced production critical findings from 4 to 0, with 2 high findings remaining.

Still blocking Stage 5 closure:
1. Resolve remaining production high findings (tar and zod) with compatible dependency/source changes, and resolve remaining full-tree high/critical findings where applicable. Do not copy the experiment lockfile without aligning Capacitor core/CLI/platform/plugin versions.
2. Complete real-browser responsive, keyboard, accessibility, storage, backup/restore and cross-feature QA. No live browser test was performed in this session.
3. Add/perform deeper IndexedDB backup/restore round-trip, notification cleanup and partial-failure tests.
4. Benchmark the single offline model and any zero-cost online adapter on real target devices with consented Nigerian-English samples.
5. The 12 Fast Refresh warnings are non-blocking development-refresh warnings but remain to be cleaned up if practical; no blanket suppression.
6. Native APK, physical-device notifications/alarms and biometrics remain deferred under the web-only scope.

**Stage 5 is not complete.** Automated CI is green, but the outstanding security and real-browser/device QA conditions are not yet satisfied. Do not start Stage 6, mark Stage 5 complete, or merge to main without the required verification and explicit owner approval.


## Owner speech-recognition clarification — device service is default; offline model optional (2026-12-13)

This latest decision supersedes earlier offline-first/default-model download proposals:
- Default voice transcription uses the device/OS speech-recognition service where available. On native mobile, retain the existing Capacitor speech-recognition integration. On web, use the browser's Web Speech implementation where supported.
- The default route must not require downloading a separate Daily Nova model. If the user declines/skips the optional offline-model download, explain that they can continue using device/browser speech recognition.
- The offline model is optional and user-initiated. Do not auto-download at install or without approval. Show download size first; after approval, download/cache it and provide removal controls.
- Do not describe device/browser recognition as guaranteed offline. OS and browser implementations may use on-device language packs or remote vendor processing. Disclose possible off-device processing before use; never silently change routes or upload audio.
- If device/browser recognition is unavailable, explain this and offer the optional offline model only where supported.
- The existing speech-correction feature remains a local, personal correction mechanism. It is not a shared model-training dataset.
- Future ForgeX speech-model development is a separate research programme. Do not use Diary, Journal, Notes or other personal content for training. Any future contributions require separate explicit opt-in, data minimisation, review, deletion/withdrawal rules and licensing/consent checks. Prefer licensed public datasets, synthetic utterances and separately recruited volunteers initially. No collection, training pipeline, hosting or provider integration is approved now.
- A future trained model could run locally as an optional model or online behind an API; online use still requires hosting/compute, bandwidth, security and maintenance.
- Do not let speech research block approved Stage 5 application fixes.

Architecture details were appended to `docs/VOICE-TRANSCRIPTION-ARCHITECTURE.md` in commit `133cef15aeb959b1b830d7a68c2860299dfcdf7a`. This documentation update does not itself change speech-recognition code or prove platform behaviour.

## Owner decision update — permission transparency, removable offline model, and no user-data training (2026-12-13)

The owner confirmed a product-wide consent and privacy principle for Daily Nova.

### Permission and sensitive-capability policy

- Before a feature accesses a sensitive device capability or protected data, Daily Nova must explain why it needs access and request the relevant permission/authorisation through the platform's supported flow.
- This includes microphone access for voice input, notification permission where required, and biometric/fingerprint authentication or other protected device capabilities where the operating system requires user authorisation.
- Do not assume every capability uses the same kind of runtime permission prompt. Follow the platform's actual permission/authentication mechanism; for example, biometric verification may be mediated by the operating system's biometric prompt rather than a separate app permission dialog.
- Explain the purpose in plain language before the system prompt where the platform permits. Do not request access before it is relevant to a user-initiated feature.
- If permission is denied or unavailable, explain the effect, offer a reasonable alternative where one exists, and keep the rest of the app usable. Do not repeatedly pressure the user.
- Do not silently activate sensors, record audio, or switch to another processing route.

### Optional offline speech-model removal

Before download, explain the model's approximate download size, storage requirement, network/data implications, and optional nature. Explicitly tell users that:
- They can remove/uninstall the downloaded model at any time, including after installation, to free device storage.
- Removing the optional model does not uninstall Daily Nova or delete the user's notes, diary, journal, tasks, habits, settings, or other app content.
- Daily Nova remains usable after removal. Voice recognition can continue through the device/OS or browser recognition service where available and supported; offline recognition that depends on the removed model will no longer be available until the user downloads it again.
- The app must not automatically redownload the model after the user removes it.

### No use of app users' data to train speech models

The owner decided that Daily Nova will not use personal app data to train or improve ForgeX's speech-recognition model.

Prohibited training sources include users' Notes, Diary, Journal, Tasks, Habits, voice recordings, transcripts, speech corrections, and other personal content. Do not silently collect, upload, pool, or repurpose this information for model development. The existing personal speech-correction feature remains local and personal; it is not a shared training dataset. No user contribution programme or training opt-in flow is planned under this decision.

### Open-source model research

ForgeX may evaluate open-source pretrained speech-recognition models as a basis for a future online recognition service or model adaptation, provided each candidate's licence permits the intended use, including commercial use if applicable. Review licence terms, attribution/share-alike obligations, model and dataset provenance, and any separate training-data restrictions before adoption. Evaluate accuracy (especially Nigerian English), latency, reliability, privacy, infrastructure/hosting costs, and maintenance. Open-source software/model weights do not make online hosting or operation automatically free.

No model, provider, hosting service, training pipeline, or integration is selected or authorised by this decision. This does not change the current default device/browser recognition route or the optional single offline-model plan.



## Stage 5 implementation update — 2026-12-14

### Repository position
- Active branch: `setup/development-workspaces`.
- No changes were made to `main`; no merge was performed.
- Stage 5 remains **in progress**. Do not mark it complete based on the initial FSIE work or passing CI.

### First FSIE implementation batch
- Added standalone package under `packages/fsie/`, package name `@forgex/fsie`, version `0.1.0`.
- Added deterministic text-in/text-out API: `processSpeechText(input, options?)`.
- API handles the current supported spoken punctuation/layout phrases, spacing, sentence capitalisation, and explicitly supplied phrase corrections. It returns processed text and the correction rules that actually matched.
- FSIE itself does not capture audio, perform speech recognition, load a model, access storage, make network calls, host a service, or train on user content.
- Daily Nova's shared `src/hooks/use-speech-recognition.ts` now routes both native and browser recognition output through FSIE. Existing app-specific correction data is read by the host hook and passed into FSIE; FSIE does not persist it.
- ForgeX SR remains a separate possible future recognition product/model. Whisper Tiny Multilingual remains a separate optional recognition candidate; neither is part of FSIE or integrated.
- Added package tests, package README, and `docs/FSIE-ARCHITECTURE.md`.
- Added root command `npm run build:fsie` and a CI step to compile the standalone package.
- No package publication or public registry release occurred.

### Verified CI
Latest verified run:
- Run: `49191718467`
- URL: https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49191718467
- Result: success.
- 96 tests passed across 12 files; 0 failed.
- Standalone FSIE TypeScript package build passed.
- ESLint: 0 errors, 12 existing Fast Refresh warnings.
- Production web build passed and build artifact uploaded.
- The build still reports existing Capacitor dynamic-import/chunk warnings and GitHub Actions Node runtime deprecation warnings.
- Latest audit snapshot remains 43 total dependency findings (15 moderate, 23 high, 5 critical), including 11 production-tree findings (7 high, 4 critical). This batch did not remediate dependency vulnerabilities.

An earlier FSIE test run failed because one new test expected a period before a single line break. The assertion was corrected to match the established behaviour; the subsequent full CI run above passed. Do not conceal that initial test failure when explaining the test-driven process.

### Important FSIE limitations
- The initial formatter preserves the existing broad spoken-command behaviour. It is not yet context-aware; ordinary words such as "comma" or "period" can still be interpreted as commands in ambiguous contexts. This remains an open improvement with explicit test requirements.
- Correction-learning risk is now mitigated with a conservative gate: learning is allowed only for a single dictated segment in a field that was empty before recognition, and only when the saved text has the same word count as the transcript. Existing content, repeated dictation sessions and obvious appended text are excluded. This is safer but not a complete insertion-range solution; equal-word-count manual edits can still be ambiguous, so exact editor-range tracking remains open.
- No offline speech model was integrated or selected. No new online provider or hosted inference service was added.
- CI success is not proof of real-browser microphone behaviour. Cloudflare preview and user-side browser testing remain outstanding.
- Native APK, alarms, notifications and biometric physical-device tests remain deferred under the current web-only scope.

### Next Stage 5 work
1. Strengthen backup/restore and Clear All Data tests, especially IndexedDB round-trip, transaction failure, partial restore reporting, and app-owned notification cleanup.
2. Fix any defects exposed by those tests without silently losing existing data.
3. Correct the voice-learning session boundary before treating personal correction learning as safe.
4. Add context-aware spoken punctuation handling so ambiguous ordinary words remain words.
5. Continue the approved P0/P1 work: storage resilience, PIN, reminder/task consistency, unified search, tags, minute-level time picker, Dashboard/Timeline consistency, and accessibility.
6. Continue safe dependency remediation only after checking Capacitor core/CLI/platform/plugin compatibility; do not copy the isolated dependency experiment lockfile.
7. Test the Cloudflare web preview in a real browser and record user-observed results. Native-only behaviours remain separate.



### Cloudflare preview deployment — 2026-12-14
- The FSIE-integrated web build was deployed successfully to Cloudflare Pages.
- Deployment run: `49191718497` — https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49191718497
- Exact deployment URL reported by Wrangler: https://ad8befff.daily-nova-glow.pages.dev
- The preview is deployed; actual microphone/voice behaviour has not yet been manually verified by the owner in a browser.
- This preview is web-only and does not verify native notifications, alarms, biometric authentication, or APK behaviour.



### Stage 5 follow-up — data safety, Dashboard selection, and speech privacy (2026-12-14)

#### Implemented and verified
- Fixed IndexedDB backup reads so a backup is not reported successful until the entire read transaction completes. Transaction error/abort rejects the backup instead of returning partial records. Regression test covers a request that succeeds before its transaction aborts.
- Removed unsafe explicit `any` types from the IndexedDB test fake without suppressing lint rules.
- Added a Dashboard next-task selector that chooses the earliest actionable future reminder; excludes completed, paused, unscheduled, invalid and overdue tasks, and respects a future snooze time. Added tests for storage order, task state and snoozing.
- Added a first-use speech-processing disclosure before microphone permission/recognition begins. Acceptance is remembered locally; declining stops before permission is requested. If local storage is unavailable, the disclosure is asked again rather than assuming consent.
- Device/browser speech recognition now uses the device/browser locale (for example `en-NG`, `fr-CA`, or `yo-NG`) instead of hard-coded `en-US`; invalid/missing locale safely falls back to `en-US`.
- FSIE remains deterministic, local text-in/text-out and separate from speech recognition. No recognition model or hosted service was added.

#### Verified CI and preview
- Latest verified commit: `c139b2dae31865d862b0ccf5d8a2c4fab193ed2a`.
- CI run: `49192570943` — https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49192570943
- Result: success; 107 tests passed across 14 files, 0 failed; FSIE package build passed; ESLint 0 errors and 12 existing Fast Refresh warnings; production web build passed and artifact uploaded.
- Cloudflare preview deployment run: `49192570895` — https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49192570895
- Wrangler confirmed deployment URL: https://341024ee.daily-nova-glow.pages.dev
- The preview deployment succeeded. This tool cannot complete interactive, authenticated or device-specific user acceptance testing; owner must open the preview in a browser and exercise the flows.

#### Still open — Stage 5 is not complete
1. Owner-side real-browser QA on the Cloudflare preview, including responsive layouts, keyboard/focus, data backup/restore, Clear All Data and speech disclosure/microphone behaviour.
2. Verify the Dashboard selector against actual user scenarios, including recurring reminders; current selector uses future due/snooze timestamps and does not calculate the next occurrence for a recurring reminder whose stored due date is already in the past.
3. Fix the known speech-correction learning boundary: do not compare a recognition segment against unrelated pre-existing/manual editor content; track the exact inserted session range and test conservatively.
4. Improve context-aware spoken punctuation so ambiguous ordinary words are not automatically converted to punctuation commands.
5. Evaluate (do not silently install) the optional offline recognition model and document size, language/accent results, device requirements, licence and maintenance before any owner selection.
6. Safely resolve production dependency findings after a full Capacitor core/CLI/platform/AdMob compatibility review; do not copy the isolated dependency experiment lockfile or force major upgrades.
7. Finish accessibility and cross-feature reminder/task consistency audit; verify hosted feedback/Premium removal by dependency tracing, not just UI absence.
8. Native APK, notification/alarm and biometric device tests remain outside current web-only scope and require the owner to reopen native scope.

No merge to `main` has been made. Stage 5 remains in progress.


### Stage 5 follow-up — speech correction safeguards and final verified preview (2026-12-14)

- Added a conservative speech-correction learning gate. It records a new correction only when the editor was empty before the recognition session, exactly one speech segment was produced, and the saved text has the same word count as that segment. Existing editor content, repeated dictation sessions and obvious appended text are not used as correction evidence.
- This reduces the earlier risk of learning from unrelated pre-existing content, but does not fully solve exact insertion-range tracking. Equal-word-count manual edits can still be ambiguous; keep that as an open item rather than claiming learning is completely safe.
- Added regression tests for the conservative gate. Latest verified CI commit: `fb27980e795a27e0233b63f570cfa92ea839d314`.
- CI run `49193064710`: success; 110 tests passed across 14 files, 0 failed; FSIE package build passed; ESLint 0 errors and 13 warnings (12 Fast Refresh export-boundary warnings plus one warning category to recheck in the latest log); production web build and artifact upload passed.
- Cloudflare Pages preview run `49193064722`: success. Exact branch alias: https://setup-development-workspaces.daily-nova-glow.pages.dev. Unique deployment URL: https://b404b5c4.daily-nova-glow.pages.dev.
- No merge to `main`; Stage 5 remains in progress until remaining audits and owner-side browser acceptance are complete.

## Stage 5 verification update — 2026-12-14

**Latest verified application commit:** `4016adda269ac8f1bd6993b29d69997c894df818` on `setup/development-workspaces`.

### Automated verification
- Daily Nova CI run [#49193240831](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49193240831): **success**.
- Unit tests: **110 passed, 0 failed**.
- Standalone FSIE package build: passed.
- ESLint: **0 errors, 12 warnings**. The remaining warnings are Fast Refresh export warnings; the last React Hooks dependency warning was fixed in commit `4016adda`.
- Production web build: passed.
- Web build artifact upload: passed.
- Cloudflare Pages preview run [#49193240851](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49193240851): **success**.
- Latest preview alias: https://setup-development-workspaces.daily-nova-glow.pages.dev
- Unique deployment URL: https://a9420e9d.daily-nova-glow.pages.dev
- This is a web preview deployment, not a native APK or physical-device test.

### Verified remaining security findings
The CI dependency audit still reports **43 total findings** (15 moderate, 23 high, 5 critical) and **11 production dependency-tree findings** (7 high, 4 critical). The audit log identifies vulnerable direct/transitive dependencies including Capacitor Android/iOS, `cross-spawn`, `tar`, and `zod`. A green CI run does not remove these findings. Do not use `npm audit fix --force` or copy the experimental dependency lockfile; a coordinated Capacitor compatibility review and tested lockfile remediation are still required.

### Stage 5 closure blockers
1. **Dependency security:** latest dependency remediation reduced the production dependency audit to zero findings. The full dependency tree still reports 10 moderate findings, all currently in development tooling (glob/minimatch chain); review and resolve or explicitly document these before production release.
2. **Manual browser acceptance:** the owner still needs to open the preview and exercise core flows. No real interactive browser acceptance test has been completed in this session.
3. **Speech engine evaluation:** no offline/online provider has been selected or integrated. Actual Nigerian-English accuracy, device performance, offline behaviour and storage impact require suitable device tests and owner approval before any provider integration.
4. **Product regression/accessibility:** automated coverage has improved, but complete keyboard, responsive, screen-reader-relevant, dialog, backup/restore and cross-feature acceptance remains outstanding.
5. **Known limitations:** speech correction learning has a conservative safeguard, but exact insertion-range tracking remains open. Context-aware handling of the spoken word “period” is now implemented and has regression tests. Recurring-reminder occurrence handling has been aligned with the scheduler and covered by regression tests.

### Current boundaries
- Web app scope only. Native APK, physical notification/alarm and biometric checks remain deferred until the owner explicitly reopens native scope.
- Browser reminders remain intentionally unsupported.
- No AI assistant, cloud sync, encryption-at-rest implementation, or speech-provider integration has been added.
- No changes have been merged to `main` or Lovable's branch.

**Stage 5 remains in progress and is not being marked complete.** Close it only after the remaining security and acceptance gates are resolved or explicitly risk-accepted by the owner, with all limitations documented. Stage 6 has not started.


## Stage 5 verification update — recurring reminder alignment (2026-12-14, latest)

**Latest application commit:** `14baeb1562c66c2ef365be41c52b7cc4283b0993` on `setup/development-workspaces`.

- Dashboard Next Task now shares the recurrence calculation with the reminder scheduler through `src/lib/task-occurrence.ts`. The helper returns the next occurrence date and original zero-based occurrence index; finite repeat counts and inclusive local-calendar-day until dates are accounted for.
- The scheduler reduces the remaining repeat count by elapsed occurrences when rescheduling a stale recurring reminder, preventing time away from granting extra repeats. Future snooze time continues to take precedence in Dashboard selection.
- Regression tests cover repeat intervals, finite counts, until dates, snooze precedence and scheduler alignment.
- Latest CI run [#49194483635](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49194483635): **success**. Bun test log contains **119 passing tests and 0 failing tests**; standalone FSIE build passed; ESLint reports **0 errors and 12 Fast Refresh warnings**; production web build and artifact upload passed.
- Latest Cloudflare Pages preview run [#49194483601](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49194483601): **success**. Unique deployment: https://097a1cb8.daily-nova-glow.pages.dev. Branch alias: https://setup-development-workspaces.daily-nova-glow.pages.dev.
- The latest audit still reports **43 total findings** (15 moderate, 23 high, 5 critical), including **11 production dependency findings** (7 high, 4 critical). CI success does not mean these security findings are resolved. Do not mark the security gate complete.

### Updated open items
- Recurring reminder occurrence selection and stale rescheduling alignment are implemented and covered by the latest passing CI; remove the earlier note that this specific recurrence review is still outstanding.
- The earlier production dependency security blocker has been addressed in the latest lockfile: the production dependency audit is now at zero findings. Ten moderate development-tree findings remain, mainly glob/minimatch via tooling; do not confuse these with production dependency findings.
- Remaining Stage 5 work still includes backup/restore and data-management regression coverage, accessibility and cross-feature interaction review, speech punctuation and exact insertion-range improvements, plus dependency tracing/removal for obsolete feedback/Premium paths.
- Owner browser acceptance remains deliberately deferred until the complete Stage 5 candidate is ready. Do not ask the owner to test an interim preview.

**Stage 5 remains in progress.** No merge to `main`; no native-device acceptance is implied by this web CI/deployment.


### Stage 5 work continued — IndexedDB safety and dependency remediation (2026-12-14)

- Fixed the speech-correction IndexedDB reader so it resolves only after the complete read transaction commits. A successful `getAll()` request followed by a transaction error/abort now rejects rather than returning possibly incomplete correction data.
- Added explicit IndexedDB write-abort handling for speech-correction persistence.
- Updated the Capacitor 8 stack to a coordinated 8.x set: core, Android, iOS and CLI 8.7.1; AdMob 8.5.1; Speech Recognition 8.0.0. Also updated Capacitor Assets to 4.0.0, Vite to 6.4.6, Zod to 4.6.7, and the React Hook Form resolver to 5.2.2.
- Regenerated both `package-lock.json` and `bun.lock` on a GitHub Actions runner. Confirmed the npm lock resolves the intended versions. The temporary lock-refresh workflow was removed after the one-time regeneration.
- The dependency changes are not yet considered verified: the first CI attempts ran against the intentionally intermediate package/lockfile mismatch and failed; the bot-authored lockfile commit's PR checks require approval and have not been treated as passing. A fresh CI run on the final lockfile state is required.
- The previous verified baseline remains 119 passing tests, FSIE build passing, ESLint 0 errors/12 warnings, and web build passing on commit `79f9a508e485d7f673d94c7aab5f192e05c9c710`, before these dependency upgrades.
- The previous audit baseline was 43 total findings (15 moderate, 23 high, 5 critical) and 11 production-tree findings (7 high, 4 critical). A new audit must be inspected after the final dependency lockfile is validated; do not assume the upgrades resolved every finding.

**Stage 5 remains in progress.** No merge to `main` has been made.
### Stage 5 work continued — search, tags, speech formatting and security update (2026-12-14)

- Confirmed unified local search is implemented across Notes, Tasks, Habits, Diary and Journal. It searches title/body/category, groups by section, filters by section, sorts newest first and navigates to the selected record. The search filter logic has regression tests.
- Confirmed tag support exists across all five content areas. Added a tag field to Notes and Habits, added free-text custom tags to reminders/tasks, and ensured the Tags screen opens the exact selected record through its entry query.
- Context-aware spoken “period” handling is implemented in the speech formatter, with regression tests for ordinary noun phrases and clear sentence-boundary commands. This avoids treating every occurrence of “period” as punctuation.
- Existing full backup/restore and Clear All Data regression suites cover malformed backups, conflict selection, IndexedDB round trips, transaction aborts, blocked database deletion and isolation of unrelated site storage.
- Dependency remediation completed on a GitHub Actions runner. Both npm and Bun lockfiles were regenerated. The resulting npm audit reported 10 moderate findings in the development dependency tree (glob/minimatch through tooling); the production-only dependency audit is now zero findings. No high or critical production findings remain in that report.
- The first CI attempts before lockfile regeneration failed because npm package metadata and the lockfile were temporarily out of sync. The regenerated lockfile fixes the mismatch. Bot-authored follow-up checks were marked action_required and did not execute, so the latest final application source has not yet received a fresh complete CI pass.
- The latest application code changes include Notes/Habits custom tags, task custom tags, selected-tag deep-link navigation and context-aware punctuation. These changes still need a completed CI run before they are treated as verified.
- The temporary lock-refresh and dependency-remediation workflows have been removed. No temporary automation is intended to remain in the branch.

**Stage 5 remains in progress.** Remaining work includes completing a fresh CI run on the final lockfile/source state, reviewing the remaining 10 moderate development-tooling advisories, finishing exact insertion-range handling for learned speech corrections, and the final accessibility/cross-feature acceptance pass. Owner browser acceptance remains deferred until that candidate is complete. No changes have been merged to main.
### Stage 5 verification — final code candidate checkpoint (2026-12-14)

- Latest application source commit: `3ae61535faf5760e8aa4dc067fc3e7b9a882c66a` on `setup/development-workspaces`.
- Latest full CI run [#49200873524](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49200873524): **success**. It reports **127 tests across 16 files**, FSIE build passed, ESLint **0 errors / 12 warnings**, and production web build passed.
- Latest web build check [#49200878640](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49200878640): **success**.
- Latest Cloudflare Pages preview run [#49200873461](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49200873461): **success**. Unique preview: https://9a777818.daily-nova-glow.pages.dev. Branch alias: https://setup-development-workspaces.daily-nova-glow.pages.dev.
- npm audit totals: 10 moderate, 0 high, 0 critical; production-only audit: **0 findings**. The remaining 10 moderate findings are in development tooling (glob/minimatch chain), not production dependencies.
- Note PDF export now uses the shared multi-page PDF builder; regression tests verify three-page output and content beyond the first page is retained.
- Speech correction learning now requires a stable unchanged-word anchor plus a local correction run, in addition to the earlier single-segment/empty-editor/equal-word-count safeguards. Full same-length rewrites with no unchanged words are rejected. Exact editor insertion-range tracking is still not implemented.
- Notes, Habits and Tasks now support custom tags; Diary and Journal already supported tags. Unified local search spans all five sections, and the Tags screen opens the exact selected record.
- Removed obsolete Supabase client integration and outdated feedback-service policy wording. The current app source contains no Supabase SDK dependency or Premium/subscription/ad-removal interface references in the audited app shell/settings/navigation/ad components. AdMob monetisation itself remains as previously approved.
- No changes have been merged to `main` or Lovable's branch. Native APK/device acceptance remains deferred by the owner-approved scope.

**Stage 5 code candidate is ready for the owner's single end-to-end web acceptance pass.** Stage 5 is not marked closed until that acceptance is completed and any defects found are fixed. Remaining limitations are exact speech insertion-range attribution and the 10 moderate development-tooling advisories; neither is represented as resolved. Accessibility and cross-feature checks have automated/static coverage but still need real browser interaction and assistive-technology acceptance.
### Final checkpoint — current branch head (2026-12-14)

- Current branch head at this documentation update: `68a756c025bc894464539eacb98a92d9b2fd19ef`.
- Final CI on that exact branch head [#49201034744](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49201034744): **success**; 127 tests across 16 files, FSIE build, lint (0 errors / 12 warnings), web production build and artifact upload all passed.
- Final Cloudflare preview on the same branch head [#49201034740](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49201034740): **success**. Preview URL: https://edf0ee9e.daily-nova-glow.pages.dev. Branch alias: https://setup-development-workspaces.daily-nova-glow.pages.dev.
- Final audit on that CI run: 10 moderate development-tree findings; production-only audit 0 findings.
- This remains a web-only candidate. Do not claim native APK/device acceptance, real assistive-technology acceptance, or exact speech insertion-range attribution.

## Stage 5 closure decision — engineering scope complete (2026-12-14)

The owner has asked to wrap up Stage 5 without another full manual acceptance cycle. Close the **Stage 5 engineering implementation** on this branch based on the verified automated candidate, while keeping release/real-device acceptance explicitly separate.

### Closed engineering scope
- The implementation set listed in the preceding Stage 5 verification checkpoint is considered complete for the web scope.
- Latest documented automated verification: 127 tests across 16 files; FSIE package build passed; ESLint 0 errors / 12 warnings; production web build passed; production-only dependency audit 0 findings.
- The remaining 10 moderate findings are in development tooling (glob/minimatch chain). Track them as maintenance/tooling debt; they are not production dependency findings.
- No further Stage 5 feature expansion is authorised by this closure note.

### Explicitly deferred — not claimed as tested or solved
- Exact speech editor insertion-range attribution remains a known limitation. The conservative correction-learning safeguards stay in place; exact range tracking is deferred to a future speech-engine improvement.
- Real interactive browser, keyboard, responsive and assistive-technology acceptance has not been performed by this session. Treat it as a release smoke-test gate, not as completed automated coverage.
- Native APK, physical alarms/notifications, biometrics and device-specific speech benchmarking remain outside this web-only Stage 5 scope.

### Release and branch boundaries
- Stage 5 engineering is closed on `setup/development-workspaces`; this does **not** certify release readiness or claim owner acceptance testing.
- Keep `main` and `lovable/nova-development` unchanged. No merge or production release is authorised by this note.
- If the owner later chooses to run the short release smoke test, fix any confirmed regressions before release. Otherwise, the known limitations above remain visible and deferred rather than silently represented as complete.

## Stage 5 closeout — owner confirmation and final verification (2026-12-14)

The owner has now explicitly asked to complete and wrap up Stage 5. This confirms the previously recorded decision to close the **web-scope engineering implementation** on `setup/development-workspaces`, without pretending that manual browser acceptance, native-device testing, or the known speech insertion-range limitation have been completed.

### Final verified closeout commit
- Commit: `52281313ad54f31466f79250a3453045af6e8b07` — [closeout commit](https://github.com/Samuel2008-lang/daily-nova-glow/commit/52281313ad54f31466f79250a3453045af6e8b07).
- Daily Nova CI run [#49201712052](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49201712052): **success**.
- Tests: **127 passed, 0 failed**, across 16 files.
- Standalone FSIE TypeScript build: passed.
- ESLint: **0 errors, 12 warnings**; remaining warnings are React Fast Refresh export-boundary warnings, not hook-dependency warnings.
- Production web build and artifact upload: passed.
- Dependency audit: **0 production dependency findings**; **10 moderate findings** remain in the development dependency tree (including tooling-related glob/minimatch and TypeScript ESLint dependencies). These remain maintenance debt and must be reviewed before future dependency upgrades.
- Cloudflare Pages preview deployment run [#49201712072](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49201712072): **success**.
- Preview URL: https://4c4c1e7f.daily-nova-glow.pages.dev
- Branch preview alias: https://setup-development-workspaces.daily-nova-glow.pages.dev

### Stage 5 engineering scope closed
The approved web-scope implementation and automated regression work recorded in the preceding Stage 5 entries are closed on this branch. This includes the approved data-safety, backup/restore, PIN, reminder/task consistency, unified search, tags, minute-level time selection, Dashboard/Timeline, accessibility code changes, feedback/Premium cleanup, export, privacy, speech-formatting and dependency-remediation work.

### Explicitly not claimed complete
- Exact speech editor insertion-range attribution is not implemented. Conservative correction-learning safeguards remain; do not claim perfect attribution.
- No interactive browser session or assistive-technology acceptance was performed by this GitHub workflow. Responsive layout, keyboard interaction, microphone permission/disclosure behaviour and end-to-end backup/restore still require a real-browser smoke test before release.
- No Nigerian-English offline-model benchmark or online-provider integration was completed. No model/provider was selected; no paid speech API or automatic billing was introduced.
- Native APK, physical alarms/notifications, biometric behaviour and device-specific tests remain outside the approved web-only scope.
- Ten moderate development-tooling audit findings and 12 non-blocking Fast Refresh lint warnings remain recorded above.

### Final boundary
- **Stage 5 engineering: closed for the web scope on this branch.**
- **Release readiness / owner acceptance: not certified.**
- Stage 6 has not started.
- No merge to `main`, no change to `lovable/nova-development`, and no production release was performed or authorised.

## Owner clarification — native APK testing is a later milestone (2026-12-14)

The owner clarified that native APK testing should happen **when the web application is converted into an APK**. Therefore:
- APK installation, native notification/alarm behaviour, biometric flows, and physical-device speech checks are **not Stage 5 blockers**.
- When APK packaging begins, explicitly identify the APK build as the point at which the owner should be invited to test the native app. Do not ask for APK/device testing before an APK candidate exists.
- This does not waive the separate web-preview checks: browser interaction, responsive layout, keyboard accessibility, speech permission/disclosure behaviour, and backup/restore still need web acceptance before claiming web release readiness.
- Exact speech insertion-range attribution remains an identified implementation limitation unless it is implemented and regression-tested; do not silently mark it complete.



## Stage 5 final engineering completion — speech insertion and regression verification (2026-12-14)

- Implemented captured editor-range insertion for voice transcription. The caret or selected-text range is captured when voice input is activated and used when the transcript is returned.
- Wired the behaviour into Notes, Diary, Journal, and the Habit name field. Existing callers without a range callback retain their prior result callback behaviour.
- Added the shared `insertSpeechAtRange` helper with regression coverage for caret insertion, selection replacement, word spacing, punctuation, stale-range clamping, and empty transcripts.
- Implementation commit: `5c5f0caa21ae58bc7d2fce40cde1fb5b6eb623bc`.
- Daily Nova CI [run #470](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49204842939): **success**. Test output: **133 passed, 0 failed**; FSIE package build passed; ESLint **0 errors / 12 existing Fast Refresh warnings**; production web build and artifact upload passed.
- Daily Nova Web CI [passed](https://github.com/Samuel2008-lang/daily-nova-glow/actions/runs/49204842950).
- Production dependency audit remains at **0 findings**. The full dependency tree retains **10 moderate development-tooling findings**; these are maintenance debt, not production dependency findings.

### Stage 5 decision and remaining release boundaries

**Stage 5 web engineering implementation is complete on `setup/development-workspaces`.** The previously open exact speech insertion-range implementation has now been delivered and covered by regression tests.

This completion does not claim:
- A live interactive browser/assistive-technology session or manual release smoke test. The available session did not perform those real-user acceptance checks.
- Native APK/device acceptance. As requested, native installation, physical alarms/notifications, biometrics, and device-specific speech checks happen only when an APK candidate is prepared.
- Offline Nigerian-English speech benchmarking or a selected/integrated speech provider.

The 10 moderate development-tooling audit findings and 12 non-blocking Fast Refresh lint warnings remain documented maintenance items. Production dependency audit is clear. No changes have been merged to `main` or `lovable/nova-development`; no production release has been performed. **Stage 6 has not started.**

---

## Claude session handover — 2026-12-30

The owner asked Claude to fix his Daily Nova problem list on `setup/development-workspaces` and to record where it stopped. `main` and `lovable/nova-development` were not touched. The owner now also wants an Android APK.

### Changes made
- `685d2dc`: a range cancel (from ID 1003) was deleting Diary/Journal follow-up reminders 1011/1012; summary reminder minutes now roll over the hour.
- `77b3e1c`: `SwipeRow` swipe actions (Tasks, Notes, Timeline), Timeline pull-to-refresh, `content-visibility` on Timeline rows.
- `869ad70`: labels on several icon buttons, higher input border contrast, `docs/DATA-ARCHITECTURE-PLAN.md`.
- The commit adding this section: lighter red for destructive text.

### Verification
- CI passed on `869ad70` (tests, browser smoke tests, lint, web build, Android debug APK). Check CI for later commits.
- Nothing above has been tested on a physical phone. No new tests were written for these changes.

### Seen in code but not verified on a device
Shared daily quote and midnight change, quote cache/history/favourites limits, Notes/Journal prompts, voice stop button and pause handling, task double-save guard. The 231 diagnostic checks are covered by a catalogue test; they were not run.

### Still open
- Owner device testing: reminders (including Android "Alarms & reminders" permission), background notifications, voice with noise, rewarded ads, swipe and pull gestures.
- Full WCAG audit (only a partial pass was done).
- True list virtualisation for Timeline (only the lighter rendering hint is in).
- Cloud sync, end-to-end encryption, subscription: not started. Waiting for owner answers: (1) use Supabase for sync? (2) what does a subscription unlock and at what price? (3) is losing cloud data with a lost key acceptable?
- SQLite/CRDT: plan only.


### Owner decisions — 2026-12-30 (these override the open questions above)
- No cloud sync.
- No subscription.
- Encryption is wanted; the design is still under discussion and not implemented. Today only the PIN is protected (hashed); app content is not encrypted.

### Later on 2026-12-30
- `40891be`: full backups are password-encrypted (old plain backups still restore), main screens preload, loading state centred, CRDT/sync dropped from the data plan. CI passed.
- Next commit: task complete/delete updates the screen before Android scheduling finishes.
- Owner dropped true virtual scrolling.
- Code review only (no device run): repeat-date logic, Habits/Search mic wiring, diagnostic pause/resume and notification hooks. No defects fixed there.
- Known low-risk issue: notification IDs are hashed into overlapping numeric ranges (tasks and habits), so a rare collision is possible. Changing it needs a migration of scheduled alarms.
