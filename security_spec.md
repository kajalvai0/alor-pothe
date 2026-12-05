# Security Specification — Alor Pothe Sofor

## 1. Data Invariants
1. **Default-Deny Baseline**: Every unmapped path under `/databases/{database}/documents` is explicitly denied (`allow read, write: if false`).
2. **Verified Admin Governance**: Only users authenticated via Google with `request.auth.token.email_verified == true` matching the bootstrapped administrator email (`tayebkjl@gmail.com`) or listed in `/admins/{uid}` may mutate `site_settings`, `slides`, `categories`, `questions`, or `admins`, or delete/update `leaderboard` records.
3. **Strict Schema & Size Boundaries**: Every document creation and update passes a standalone `isValid[Entity](incoming())` validator enforcing `keys().hasAll(...)`, `keys().hasOnly(...)`, data types, numeric bounds, and `.size()` caps on every string and array.
4. **Authenticated Leaderboard & Zero PII Exposure**: Submitting a professional quiz (`mode: "timed"`) score to `/leaderboard/{id}` strictly requires verified Google/Gmail authentication (`request.auth.token.email_verified == true`) with `uid == request.auth.uid`. Public `leaderboard` documents never store email addresses or private account PII.
5. **Temporal Integrity**: Server timestamps (`request.time`) are enforced on `createdAt` and `updatedAt` fields.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Site Settings Tamper**: Anonymous/signed-out `setDoc(/site_settings/main, { brandBn: "Hacked" })` -> Denied.
2. **Unverified Admin Email Spoof**: Signed-in user with `email: "tayebkjl@gmail.com"` and `email_verified: false` attempting `updateDoc(/site_settings/main, ...)` -> Denied.
3. **Unauthenticated Leaderboard Submission**: Signed-out user attempting `create(/leaderboard/{id})` -> Denied by `isSignedIn() && email_verified == true`.
4. **UID Spoofing on Leaderboard**: Signed-in user submitting `{ ...validScore, uid: "another-user-uid" }` -> Denied by `incoming().uid == request.auth.uid`.
5. **Non-Admin Question Injection**: Authenticated regular user (`email: "user@example.com"`) attempting `create(/questions/q999)` -> Denied.
6. **Self-Assigned Admin Escalation**: Regular user attempting `setDoc(/admins/{uid}, { email: "user@example.com" })` -> Denied.
7. **Shadow Field Injection on Leaderboard**: Quiz taker submitting `{ ...validScore, isAdmin: true }` -> Denied by `keys().hasOnly(...)`.
8. **Score Inflation Attack on Leaderboard**: Quiz taker submitting `{ ...validScore, score: 999999 }` -> Denied by `score <= 500`.
9. **1MB String / Resource Exhaustion Attack**: Quiz taker submitting a 2000-character `name` string to `/leaderboard/{id}` -> Denied by `name.size() <= 80`.
10. **Path ID Poisoning**: Request to `/leaderboard/bad$id*with!symbols` -> Denied by `isValidId(entryId)`.
11. **Client-Forged Timestamp Attack**: Submitting `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()` -> Denied by `createdAt == request.time`.
12. **Blanket Admin Directory Read**: Non-admin attempting `list` on `/admins` -> Denied.
