# Security Specification (Payload-First TDD)

## Data Invariants
1. A parent can ONLY read `students`, `grades`, `behaviorLogs`, `attendance`, and `meetingRequests` where `parentUid == request.auth.uid`.
2. Users cannot self-assign `admin`, `teacher`, or `counselor` roles during signup or profile updates.
3. PII (`email`, `phone`) is isolated under `/users/{uid}/private/info` and readable only by the owner or an admin.
4. `grades`, `behaviorLogs`, `attendance`, `lessons` may only be created by verified staff (`teacher`/`counselor`) or `admin` matching `teacherUid == request.auth.uid`.
5. `auditLogs` are append-only: never updatable or deletable from the client.
6. Every timestamp (`createdAt`, `updatedAt`) must equal `request.time`.
7. Every ID path variable must satisfy `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
8. Every string field enforces strict `.size()` bounds matching `firebase-blueprint.json`.

## The Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/students` -> DENIED.
2. Parent creates `/grades/g1` -> DENIED (not staff/admin).
3. Parent updates `/users/{selfUid}` setting `role: "admin"` -> DENIED (role escalation blocked).
4. Shadow field on `/grades/g1` create (`isVerified: true`) -> DENIED (`hasOnly`).
5. Spoofed `teacherUid` on `/behaviorLogs/b1` create -> DENIED (`teacherUid == request.auth.uid`).
6. Cross-parent read of `/grades/g1` belonging to another `parentUid` -> DENIED.
7. Blank/unbounded `note` > 400 chars on `/behaviorLogs/b1` -> DENIED.
8. Client-forged `createdAt` timestamp not equal to `request.time` -> DENIED.
9. Non-owner reads `/users/{otherUid}/private/info` -> DENIED (PII isolation).
10. Parent modifies `score` on `/grades/g1` -> DENIED.
11. Teacher deletes `/auditLogs/a1` -> DENIED (immutable audit trail).
12. Malicious 1.5KB doc ID injection on `/students/{longId}` -> DENIED (`isValidId`).
