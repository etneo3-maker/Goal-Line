# Security Summary

**Reviewed Files**: 19 (`server.ts`, `firestore.rules`, `firebase-blueprint.json`, `firebase-applet-config.json`, `security_spec.md`, `package.json`, `vite.config.ts`, `index.html`, `src/App.tsx`, `src/firebase.ts`, `src/utils/cupConfig.ts`, `src/utils/cupTournament.ts`, `src/utils/playerAuth.ts`, `src/utils/globalReset.ts`, `src/components/PlayerAuthGate.tsx`, `src/components/PlayerAccountModal.tsx`, `src/components/AdminConsoleModal.tsx`, `src/components/CupChampionshipPanel.tsx`, `src/components/CupQualificationsView.tsx`)
**Issues Resolved**: 5 fixed in code and rules (`server.ts`, `vite.config.ts`, `firestore.rules`, `src/utils/cupConfig.ts`, `src/utils/playerAuth.ts`, `src/components/AdminConsoleModal.tsx`, `src/components/CupQualificationsView.tsx`, `src/components/CupChampionshipPanel.tsx`, `src/components/PlayerAccountModal.tsx`, `src/App.tsx`); remaining Play Store App Check and anti-cheat items tracked under `Needs Follow-Up`.

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Unauthenticated Server Storage Endpoint | `server.ts` | 14–26 | Legacy `/api/state` routes (`GET`, `POST`, `DELETE`) read, overwrote, and deleted a shared `.data/goal-line-state.json` file up to 4 MB without authentication, even though the client app does not call `/api/state`. | High | Fixed | Removed the unused `/api/state` filesystem endpoints and added an explicit `404` JSON guard on `/api` so unauthenticated callers cannot write to server disk or fall through to SPA HTML. |
| Missing HTTP Security Headers | `server.ts` | 14–20 | Express responses did not include baseline MIME-sniffing, referrer, DNS prefetch, or browser permission restrictions. | Medium | Fixed | Added `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-DNS-Prefetch-Control: off`, and `Permissions-Policy` headers while keeping iframe preview compatibility. |
| Service Worker Intercepting Verification Paths | `vite.config.ts` | 63 | PWA `navigateFallbackDenylist` excluded `/api/` and `/__/`, meaning future Android TWA `/.well-known/assetlinks.json` or AdMob `app-ads.txt` requests could be intercepted by the SPA shell fallback. | Medium | Fixed | Added `/^\/\.well-known\//` and `/^\/app-ads\.txt$/` to `navigateFallbackDenylist`. |
| Provisional Cup Capacity & Test Bypasses Open to Non-Admins | `firestore.rules`, `src/utils/cupConfig.ts`, `src/components/AdminConsoleModal.tsx`, `src/components/CupChampionshipPanel.tsx`, `src/components/CupQualificationsView.tsx`, `src/App.tsx` | `firestore.rules` 69–89, 737–785, 1133–1281, 1385–1409 | `isCupTestCommander()` allowed `existing().createdByUid == request.auth.uid` to prematurely close a Cup below 40 teams; `CupQualificationsView` exposed `testBypassScheduleGate` whenever preview `onOpenAdminConsole` was present; Final crowning did not check `ko_FINAL_1_l1`. | High | Fixed | Removed `isCupTestCommander()` and preview UI test switches. Added `/appControl/cupConfig` (`maxTeamsPerCup` `2..40`), Action 0, and Action 1B restricted exclusively to `isAdminConsoleUser()` (`email_verified == true` for `etneo3@gmail.com`) inside `AdminConsoleModal`; gated `testBypassScheduleGate` and `AdminConsoleModal` access in-app strictly on `isVerifiedAdminUser`; enforced `ko_FINAL_1_l1` winner validation in Action 8. |
| Missing Player Self-Service Account Deletion & Cross-Device Nick Ownership | `firestore.rules`, `src/utils/playerAuth.ts`, `src/components/PlayerAccountModal.tsx`, `src/components/CupQualificationsView.tsx`, `src/App.tsx` | `firestore.rules` 91–116, 837–846, 945–978, 1054–1082 | Players had no verified self-service account deletion flow required by Google Play policy, and cross-device anonymous UID rotation could block re-authenticated Nick owners from managing their published squads and open Cup matches. | High | Fixed | Added `deleteCurrentPlayerAccount()` with atomic batch deletion of `playerAccounts/{nickKey}`, `playerDirectory/{nickKey}`, `playerProfiles/{uid}`, owned `cupSquads`, open `cupMatches`, and Firebase Auth user, accessible via `PlayerAccountModal` from the header Player badge. Added `isAccountNickOwner()` / `ownerNickKey` checks tied to `playerAccounts/{nickKey}.activeUid == request.auth.uid`. |
| Client-Side Auth Proof & No App Check / Anti-Cheat | `firestore.rules`, `src/utils/playerAuth.ts`, `src/components/CupQualificationsView.tsx` | `firestore.rules` 850–910, 1463–1545 | Anonymous auth + deterministic client PBKDF2 proof without Firebase App Check, per-login challenge nonce, or server-side Cup score/ability verification leaves registration quotas and online Cup results exposed to modified clients or bots. | High | Needs Follow-Up | Next Play Store hardening steps: enable Firebase App Check (Play Integrity + reCAPTCHA v3), enforce API key Android/origin restrictions, migrate login/anti-cheat verification server-side via Cloud Functions/Admin endpoint, and add Play Store Privacy Policy + UGC moderation. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Default-Deny Firestore Rules | `firestore.rules` | Starts with `match /{document=**} { allow read, write: if false; }` and validates every collection using strict schema allowlists (`keys().hasOnly(...)`) and `affectedKeys().hasOnly(...)`. |
| Admin-Only Cup Capacity & Early Start | `firestore.rules`, `src/utils/cupConfig.ts`, `src/components/AdminConsoleModal.tsx` | `/appControl/cupConfig` (`maxTeamsPerCup` 2..40), `cupTournaments` Action 0 (adjust open `maxTeams`), and Action 1B (close `REGISTRATION` early) require `isAdminConsoleUser()` (`request.auth.token.email_verified == true && email == 'etneo3@gmail.com'`). |
| PII Isolation | `firestore.rules`, `src/components/CupQualificationsView.tsx` | Optional contact emails (`contactEmail`) are stored exclusively inside `playerProfiles/{uid}` (`allow get` restricted to `uid == request.auth.uid`, `allow list: if false`); public Cup collections receive only non-PII `ownerName`, optional `ownerNickKey`, and optional `ownerEmailHash`. |
| Atomic Self-Service Account Deletion | `firestore.rules`, `src/utils/playerAuth.ts`, `src/components/PlayerAccountModal.tsx` | Requires current password verification (`verifyPlayerPasswordVerifier`) and explicit `ELIMINA` confirmation; `playerDirectory/{nickKey}` delete rule enforces `get(playerAccounts/{nickKey}).activeUid == request.auth.uid && !existsAfter(playerAccounts/{nickKey})`. |
| Safe React Rendering & No Secret Keys in Client | `src/`, `.env.example` | No raw HTML injection (`dangerouslySetInnerHTML`, `innerHTML`) or dynamic code evaluation (`eval`, `new Function`) found across client source files; no private server secrets stored in `VITE_` client environment variables. |
| Firestore Rules Static Linter | `eslint.config.mjs`, `firestore.rules` | `npx eslint firestore.rules` completed with zero warnings or errors. |
| Dependency Audit | `package.json`, `bun.lock` | `bun audit` found 9 transitive advisories only in legacy `firebase` compat/database subpackages (`@grpc/grpc-js`, `websocket-driver`) and build/lint dev dependencies (`glob`, `minimatch`), with zero direct vulnerabilities in React/Vite runtime code. |

## PoC Verification

### Unauthenticated Server Storage Endpoint (`/api/state`)

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unauthenticated Server File Read / Write / Delete |
| Impact | High |
| Affected File | `server.ts:14-26` |
| Test Scenario | Unauthenticated `POST /api/state` (or `GET`/`DELETE /api/state`) attempting to overwrite `.data/goal-line-state.json` on the Node server |

#### How It Was Fixed
Removed the unused `/api/state` file persistence routes and `.data` filesystem handlers, replacing all `/api/*` paths with a `404` JSON response (`Cache-Control: no-store`) and adding baseline HTTP security headers.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | A `POST /api/state` or `GET /api/state` request arrives at the Express app in `server.ts` | Security headers middleware (`server.ts:14-20`) runs first |
| 2 | Express routes `/api/state` to the `app.use('/api', ...)` guard (`server.ts:23-26`) | Request is intercepted before static/SPA handlers |
| 3 | Handler sets `Cache-Control: no-store` and returns HTTP `404` `{ error: 'Endpoint non disponibile.' }` | **Handled Safely** (no disk read/write/delete occurs) |

#### Conclusion
**Fix Verified** - Because the `/api/state` routes and `.data` filesystem handlers were completely removed and `/api` unconditionally returns `404`, unauthenticated requests can no longer read, overwrite, or delete server files.

### Admin-Only Cup Capacity (< 40) & Early Tournament Closure

#### Summary
| Field | Value |
|---|---|
| Issue Type | Broken Access Control / Privilege Escalation by Tournament Creator |
| Impact | High |
| Affected File | `firestore.rules:69-89, 737-785, 1133-1281` |
| Test Scenario | Non-admin user creating a `cupTournaments` doc with `maxTeams: 4`, calling Action 0 to shrink `maxTeams`, or calling Action 1B (`REGISTRATION -> KO_SF`) early |

#### How It Was Fixed
Removed `isCupTestCommander()`, added `/appControl/cupConfig` writable only by `isAdminConsoleUser()`, enforced `incoming().maxTeams == configuredCupMaxTeams() || isAdminConsoleUser()` on `create`, and restricted Action 0 and Action 1B strictly to `isAdminConsoleUser()`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Non-admin attempts `setDoc` on `appControl/cupConfig` with `maxTeamsPerCup: 8` | `firestore.rules:741-782` evaluates `isAdminConsoleUser()` (`email_verified == true && email == 'etneo3@gmail.com'`) -> `false` (**PERMISSION_DENIED**) |
| 2 | Non-admin attempts `create` on `cupTournaments` with `maxTeams: 8` while `cupConfig` is `40` | `firestore.rules:1137` evaluates `incoming().maxTeams == configuredCupMaxTeams() || isAdminConsoleUser()` -> `false` (**PERMISSION_DENIED**) |
| 3 | Tournament creator attempts `update` via Action 0 or Action 1B | `firestore.rules:1170, 1248` require `isAdminConsoleUser()` -> `false` (**Handled Safely**) |

#### Conclusion
**Fix Verified** - Only the verified administrator (`etneo3@gmail.com`) via `AdminConsoleModal` can set Cup capacity below 40 or close `REGISTRATION` early.

### Atomic Player Self-Service Account Deletion

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Play Store Account Deletion Compliance & Orphaned Nick Directory Records |
| Impact | High |
| Affected File | `firestore.rules:837-846`, `src/utils/playerAuth.ts`, `src/components/PlayerAccountModal.tsx` |
| Test Scenario | Signed-in Player deletes their own account (or an attacker attempts to delete another Player's `playerDirectory/{nickKey}`) |

#### How It Was Fixed
Added password-verified `deleteCurrentPlayerAccount()` executing an atomic `writeBatch` over `playerAccounts/{nickKey}` + `playerDirectory/{nickKey}` + `playerProfiles/{uid}` and enforcing `!existsAfter(/databases/$(database)/documents/playerAccounts/$(nickKey))` plus `activeUid == request.auth.uid` in `firestore.rules`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Authenticated owner enters current password + `ELIMINA` in `PlayerAccountModal` | `deleteCurrentPlayerAccount` verifies password verifier and binds `activeUid` if rotated |
| 2 | Client commits atomic batch deleting `playerAccounts/{nickKey}`, `playerDirectory/{nickKey}`, and `playerProfiles/{uid}` | `firestore.rules:838-846` checks `activeUid == request.auth.uid && !existsAfter(...playerAccounts/{nickKey})` -> `true` (**Allowed atomically**) |
| 3 | Non-owner tries to delete someone else's `playerDirectory/{nickKey}` | `activeUid == request.auth.uid` fails -> **Handled Safely (PERMISSION_DENIED)** |

#### Conclusion
**Fix Verified** - Players can permanently self-delete their account and reclaimable directory/profile data, while cross-account deletions are denied by Firestore rules.
