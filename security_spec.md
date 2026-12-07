# Security Specification — Qualificazioni Coppe, Iscrizione Player & Campionati Online

## 1. Data Invariants
1. **Mandatory Player Registration, Cross-Device Ownership & Atomic Account Deletion (`appCounters/players`, `playerDirectory/{nickKey}`, `playerAccounts/{nickKey}`)**:
   - Before entering the game, every player MUST register a globally unique `nick` (`2–24` chars, normalized to unique `nickKey` `^[a-z0-9_]{2,32}$`) and a secret password.
   - Plaintext passwords are NEVER stored locally, transmitted, or persisted in Firestore. The client derives a salted PBKDF2-HMAC-SHA256 `clientProof` (`64`-char hex) and stores only `verifierHash = base64(sha256(clientProof))` inside `playerAccounts/{nickKey}`.
   - Registration executes atomically inside a Firestore transaction across `appCounters/players`, `playerDirectory/{nickKey}`, `playerAccounts/{nickKey}`, and `playerProfiles/{uid}`, strictly verifying `totalRegistered == existing + 1`, `registrationNumber == totalRegistered`, and `lastNick == directory.nick`.
   - Subsequent logins verify `hashing.sha256(incoming().lastLoginProof.toUtf8()).toBase64() == existing().verifierHash` inside Firestore Security Rules before binding `activeUid` to `request.auth.uid` and syncing `playerProfiles/{uid}`.
   - `cupSquads`, `cupMatches`, and `cupTournaments/entries` may record `ownerNickKey` (`homeNickKey`/`awayNickKey`), allowing the verified owner whose `playerAccounts/{nickKey}.activeUid == request.auth.uid` to manage their teams and play fixtures across devices without opening access to anyone else.
   - Self-service account deletion is atomic: a player may delete `playerAccounts/{nickKey}` and `playerDirectory/{nickKey}` ONLY together in the same batch (`!existsAfter(...)`) while `activeUid == request.auth.uid` (and after password verification), preventing orphaned directory or credential entries.
2. **Strict PII Isolation (`playerProfiles/{uid}`)**:
   - Optional contact emails (`contactEmail`) are stored exclusively inside `playerProfiles/{uid}` where `allow get, create, update, delete` is restricted strictly to `request.auth.uid == uid && isSignedIn()`, and `allow list` is unconditionally `false`.
   - Public collections (`playerDirectory`, `cupSquads`, `cupMatches`, `cupTournaments`, `entries`, `fixtures`) MUST NEVER store raw email addresses, passwords, or password hashes.
3. **Admin-Only Cup Capacity & Early Closure (`/appControl/cupConfig`, `cupTournaments`)**:
   - Only verified `etneo3@gmail.com` (`request.auth.token.email_verified == true`) may create/update `/appControl/cupConfig` (`maxTeamsPerCup` `2..40`, default `40`), adjust `maxTeams` on an open tournament, or prematurely close `REGISTRATION` (`2..maxTeams-1` teams).
   - Non-admin players MUST create new tournaments strictly with `maxTeams == configuredCupMaxTeams()` and CANNOT modify `maxTeams` or trigger early tournament closure (`createdByUid` grants ZERO elevated privileges).
4. **Qualification Position / Tier Alignment & Immutable Qualification Level (Top 6 Serie A)**:
   - Positions `1–2` must have `cupTier == 'CHAMPIONS'` (Golden League), `3–4` `'SILVER'` (Silver League), and `5–6` `'BRONZE'` (Bronze League), and `qualifiedLevel`, `cupTier`, `qualificationPos`, `sourceTeamCode`, `cycleNumber`, and `ownerUid` are immutable.
5. **Chronological Saturation & Final Outcome Verification**:
   - Each `CupTournament` admits squads chronologically (`enrolledOrder` `1..maxTeams`) and launches the exact knockout round matching `maxTeams` when saturated.
   - Crowning a champion (`KO_FINAL -> FINISHED`) verifies the recorded `ko_FINAL_1_l1` match score when present (or away forfeit after deadline) unless overridden by verified Admin.
6. **Authenticated Session & Server Timestamps**:
   - All writes require `request.auth != null` and `request.time` for `createdAt`/`updatedAt`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Yield PERMISSION_DENIED)
1. **Password Hash / Account Enumeration**: Any `list` query on `playerAccounts` or `get` on `playerAccounts/{otherNick}` where `activeUid != request.auth.uid`.
2. **Wrong Password Login Spoof**: Updating `playerAccounts/{nickKey}` when `sha256(lastLoginProof) != existing().verifierHash`.
3. **Non-Atomic Self-Delete**: Deleting `playerDirectory/{nickKey}` without deleting `playerAccounts/{nickKey}` (or vice versa), or deleting another player's account.
4. **Sequential Counter Tampering / Duplicate Nick**: Incrementing `appCounters/players` without atomically creating matching `playerDirectory/{nickKey}` + `playerAccounts/{nickKey}` (with matching `lastNick`), or forging `registrationNumber`.
5. **PII Snooping / Listing `playerProfiles`**: Any `list` query or `get` on `playerProfiles/{otherUid}` where `uid != request.auth.uid`.
6. **Ghost Field / Shadow Update**: Adding undeclared fields to any collection.
7. **Unauthorized Cup Capacity Change / Early Close / Global Reset**: Any non-admin user (including tournament `createdByUid`!) attempting to write `/appControl/cupConfig`, `/appControl/globalReset`, mutate `cupTournaments.maxTeams`, or close `REGISTRATION` with `< maxTeams`.
8. **Top-6 Tier / Level Forgery**: Mutating `qualifiedLevel`, `abilities` bounds, or enrolling `qualificationPos` outside `1..6` / mismatched tier.
9. **Capacity Saturation Bypass**: Enrolling into a `cupTournaments/{tid}` whose `enrolledCount >= existing().maxTeams` or `status != 'REGISTRATION'`.
10. **Forged Fixture Count or Non-Owner Fixture**: Incrementing `*PlayedCount` without `playedByUid == request.auth.uid` on the created fixture, or creating a home fixture for another player's squad.
11. **Forged Final Champion**: Transitioning `KO_FINAL -> FINISHED` with `championSquadId` equal to the team that lost `ko_FINAL_1_l1`.
12. **List Query Scraping Without Rule Filter**: Listing any public collection without `isPublic == true` (or participant/admin enforcement), or listing `appControl` / `appCounters`.
