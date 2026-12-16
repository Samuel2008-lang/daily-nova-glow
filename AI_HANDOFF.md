# Daily Nova — AI / Developer Handoff

> Canonical entry point for every new chat, AI agent or developer. Read this before making changes.

## Resume instruction
When the user says **“continue”**, do not ask them to explain Daily Nova again. Read this file, then `DEVELOPMENT_STATUS.md` and `docs/NDD_IMPLEMENTATION_PLAN.md`. Inspect the live GitHub branch head and its workflow runs, then continue with the first unfinished task in the status file. The repository is the source of truth, not an old chat summary.

## Repository and strict boundaries
- Repository: https://github.com/Samuel2008-lang/daily-nova-glow
- Active branch: `setup/development-workspaces`
- Support email: `dailynovasupport@gmail.com`
- Never merge to `main`, publish, release, deploy to production or build an APK without explicit permission.
- Preview URL must be read from the latest successful Cloudflare Pages workflow output.
- No cloud sync, account or subscription should be introduced.

## Product
Daily Nova is a privacy-first, offline-first personal productivity app. Personal content stays local. Stack: React 18, Vite 5, TypeScript 5, Tailwind CSS 3, Radix UI, Lucide and Capacitor 8. Visual direction: black/cyberpunk with neon pink, cyan and violet, glow and glassmorphism.

Features include Dashboard, separate Notes/Diary/Journal, Tasks/reminders, Habits, Quotes, Timeline, offline voice formatting/learned corrections and local backup/export. The uploaded Daily Nova Blueprint, Strategic Product Roadmap & Feature Evolution, and privacy policy in Project files are authoritative product requirements.

## Current milestone
Product roadmap Phase 5 is Task Reminder System Upgrade. Engineering Stage 5 closed within its original scope. Current work is **Engineering Stage 5 Part B — Nova Developer Diagnostics (NDD)**, not Stage 6.

The latest NDD browser failure was traced to raw History API navigation bypassing React Router. The app now exposes an allow-listed NDD navigation event bridge handled by `NddExclusiveRouteGuard`; `ui-driver.ts` uses it to navigate to actual feature screens. Runner and recovery E2E tests now wait for the rendered feature route before asserting progress. Latest code head: `37d592ddc9592de729908bc39ac7b471cbcd3f32`. Full CI runs #779 and #780 are still in browser smoke tests; the separate web build and Cloudflare preview deployment succeeded. See `DEVELOPMENT_STATUS.md` for exact run IDs and verification gates.

Read `DEVELOPMENT_STATUS.md` for current branch state, verification, failures and next actions. Read `docs/NDD_IMPLEMENTATION_PLAN.md` for approved NDD architecture and acceptance criteria.

## NDD requirements and privacy invariants
NDD is a visible feature test runner. Five web workflows navigate to actual feature screens, visibly type synthetic data, click real controls, verify NDD-only saved state, clean up fixtures and return to diagnostics.

Dedicated namespaces include:
- `dailynova_ndd_habits`, `dailynova_ndd_habits_trash`
- `dailynova_ndd_tasks`
- `dailynova_ndd_notes`, `dailynova_ndd_diary`, `dailynova_ndd_journal`
- NDD session/report metadata keys in the implementation plan.

Never let NDD read, modify, export or transmit production personal records (Notes, Tasks, Habits, Diary, Journal, location labels or attachments). No personal content in reports. Reports are manually exported, never uploaded automatically. No broad Accessibility Service or automatic notification tapping.

Exclusive Testing Mode locks normal app navigation while active, permits diagnostics and approved sandbox routes, and releases the lock on pause/stop/completion. Preserve recovery.

Android tests are device-only. Browser tests cannot prove native notification delivery, exact alarms, Strong alarm, vibration or background execution. Force-stop, shutdown, revoked permissions and battery restrictions can interrupt Android background work.

## Required methodology
The user explicitly requires **CDD, CDD and BDD**. Preserve this exact wording in project documentation. Follow the project's documented context/contract/component-driven practices and use BDD scenarios and acceptance tests for user-visible behaviour. Do not silently substitute another methodology.

For each meaningful change: inspect source/specs; define acceptance criteria; add/update unit and Playwright tests before or alongside implementation; make the smallest safe change; run focused tests, full CI, lint and builds; inspect preview; update both handoff/status files; commit only to the active branch; verify resulting GitHub Actions. Never weaken meaningful tests just to make CI green.

## Source-of-truth files
- `AI_HANDOFF.md`: this onboarding and continuation guide.
- `DEVELOPMENT_STATUS.md`: current milestone, verification and next steps.
- `docs/NDD_IMPLEMENTATION_PLAN.md`: NDD architecture, test catalog and privacy rules.
- Project files: Daily Nova Blueprint, Strategic Product Roadmap & Feature Evolution, privacy policy.

## First actions after “continue”
1. Inspect branch `setup/development-workspaces` and current head.
2. Read `DEVELOPMENT_STATUS.md`.
3. Fetch workflow runs for the actual head; inspect failed job logs.
4. Continue with the first incomplete verification gate without asking the user to repeat context.
5. Respect no-APK/no-merge/no-release boundaries.
