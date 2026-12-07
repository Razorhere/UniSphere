# Unisphere Firestore Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. **Default Deny**: All unmatched paths are denied (`allow read, write: if false;`).
2. **Verified Identity**: Every write requires `request.auth != null && request.auth.token.email_verified == true`.
3. **PII Isolation**: User email and private settings live solely in `/users/{userId}/private/account` readable only by `isOwner(userId)` or `isAdmin()`. Public profiles in `/profiles/{userId}` contain zero PII.
4. **No Self-Privilege Escalation**: Users cannot write to `/admins/{uid}`, cannot set `verified: true` on `/profiles/{uid}`, cannot self-approve `/resources/{id}` or `/verifications/{id}`, and cannot set `scope: 'campus'` on `/calendarEvents/{id}`.
5. **Master Gate & Relational Integrity**: Club sub-groups and club messages verify parent club/membership existence; direct messages verify `request.auth.uid in get(conversation).data.participantUids`.
6. **Strict Schema & Immutability**: Every create enforces `hasAll` + `hasOnly`, string `.size()` limits, bounded list sizes, and `createdAt == request.time`. Every update wraps `isValid[Entity](incoming())`, verifies immutable ownership/creation fields, enforces `updatedAt == request.time`, and restricts mutated fields via `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on Profile**: Student creates `/profiles/{uid}` with extra field `isAdmin: true`.
2. **Self-Verification Escalation**: Student updates `/profiles/{uid}` setting `verified: true`.
3. **Cross-User PII Read**: Student A attempts `get` on `/users/{studentB}/private/account`.
4. **Unverified Email Admin Spoof**: Token with `email: 'sinhaaman078@gmail.com'` and `email_verified: false` attempts admin write.
5. **Admin Registry Tampering**: Non-admin student attempts to create `/admins/{uid}`.
6. **Resource Self-Approval**: Student creates `/resources/r1` with `status: 'approved'` instead of `'pending'`.
7. **Terminal State Bypass on Verification**: Student modifies an already `approved` verification doc back to `pending`.
8. **Club Manager Hijack**: Regular student updates `/clubs/coding-club` to change `managerUid` to their own UID.
9. **Orphaned Club Message**: Non-member posts a message to `/clubs/coding-club/subgroups/dsa-prep/messages/m1`.
10. **Unauthorized DM Eavesdropping**: User C not in `participantUids` attempts `get` or `list` on `/conversations/conv-1/messages/m1`.
11. **ID Poisoning**: Attacker attempts `create` on `/opportunities/{invalid$id_with_spaces_or_200_chars}`.
12. **Client-Spoofed Timestamp / Value Poisoning**: Student sends `createdAt: "2020-01-01"` or a 10,000-character bio on profile update.
